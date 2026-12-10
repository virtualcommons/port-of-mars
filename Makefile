DB_DATA_PATH=docker/data
DATA_DUMP_PATH=docker/dump
APP_UID ?= $(shell id -u)
APP_GID ?= $(shell id -g)

ENVREPLACE := deploy/scripts/envreplace
DEPLOY_CONF_DIR=deploy/conf
ENV_TEMPLATE=${DEPLOY_CONF_DIR}/.env.template
DYNAMIC_SETTINGS_PATH=docker/config/settings.json

include config.mk
include .env

POM_SECRETS_ROOT ?= ./docker/secrets

.EXPORT_ALL_VARIABLES:

$(DB_DATA_PATH):
	mkdir -p "$(DB_DATA_PATH)"

$(DATA_DUMP_PATH):
	mkdir -p $(DATA_DUMP_PATH)

.PHONY: secrets
secrets:
	sh deploy/scripts/secret-files prepare

.PHONY: migrate-secrets
migrate-secrets:
	sh deploy/scripts/secret-files migrate

.PHONY: backup
backup:
	@set -eu; \
	umask 077; \
	if [ -d "$$DATA_DUMP_PATH" ] && [ -d "$${POM_SECRETS_ROOT:-./docker/secrets}" ]; then \
	  dump_root=$$(CDPATH='' cd "$$DATA_DUMP_PATH" && pwd -P); \
	  secrets_root=$$(CDPATH='' cd "$${POM_SECRETS_ROOT:-./docker/secrets}" && pwd -P); \
	  case "$$secrets_root/" in \
	    "$$dump_root/"*) echo "POM_SECRETS_ROOT must be outside the backed-up dump directory" >&2; exit 1;; \
	  esac; \
	fi; \
	mkdir -p backups; \
	staging_dir=$$(mktemp -d "backups/.$$(date +%Y-%m-%d_%H%M%S).XXXXXX"); \
	trap 'rm -rf -- "$$staging_dir"' EXIT; \
	trap 'exit 1' HUP INT TERM; \
	backup_dir="backups/$${staging_dir#backups/.}"; \
	docker compose exec -T db pg_dump -U "$$DB_USER" --dbname="$$DB_NAME" > "$$staging_dir/$$DB_NAME.sql"; \
	if [ -f "$$DYNAMIC_SETTINGS_PATH" ]; then \
		cp "$$DYNAMIC_SETTINGS_PATH" "$$staging_dir/settings.json"; \
	fi; \
	if [ -d "$$DATA_DUMP_PATH" ]; then \
		cp -RP "$$DATA_DUMP_PATH" "$$staging_dir/dump"; \
	fi; \
	mv -T -- "$$staging_dir" "$$backup_dir"; \
	echo "Backup saved to $$backup_dir"

.env: $(ENV_TEMPLATE)
	if [ ! -f .env ];  then \
		cp $(ENV_TEMPLATE) .env; \
	fi

.PHONY: release-version
release-version: .env
	$(ENVREPLACE) SHARED_RELEASE_VERSION $$(git describe --tags --abbrev=1) .env

docker-compose.yml: base.yml $(DEPLOY_ENVIRONMENT).yml config.mk $(DB_DATA_PATH) $(DATA_DUMP_PATH) secrets release-version
	case "$(DEPLOY_ENVIRONMENT)" in \
	  dev|staging|prod) \
	    staging=$$(mktemp "$@.XXXXXX") || exit 1; \
	    trap 'rm -f "$$staging"' EXIT; \
	    docker compose -f base.yml -f "$(DEPLOY_ENVIRONMENT).yml" config --no-env-resolution > "$$staging" \
	      && mv "$$staging" "$@";; \
	  *) echo "invalid environment. must be either dev, staging or prod" 1>&2; exit 1;; \
	esac

.PHONY: build
build: docker-compose.yml
	docker compose pull db redis
	docker compose build --pull

.PHONY: deploy
ifeq ($(DEPLOY_ENVIRONMENT),dev)
deploy: initialize
else
deploy: build
endif
	docker compose up -d --wait --wait-timeout 120

.PHONY: buildprod
buildprod: docker-compose.yml
	docker compose run --rm client npm run build
	docker compose run --rm server npm run build

.PHONY: initialize
initialize: build
	docker compose run --rm -T server npm run $(if $(filter dev,$(DEPLOY_ENVIRONMENT)),initdb,initdb:prod)

.PHONY: test-setup
test-setup: docker-compose.yml
	docker compose run --rm server bash -c "dropdb --if-exists -h ${DB_HOST} -U ${DB_USER} ${TEST_DB_NAME} && createdb -h db -U ${DB_USER} ${TEST_DB_NAME} && npm run test-setup"

.PHONY: test
test: test-setup
	docker compose run --rm client npm run test:unit
	docker compose run --rm server npm run test

.PHONY: test-server
test-server: test-setup
	docker compose run --rm server npm run test

.PHONY: docker-clean
docker-clean:
	docker compose down --remove-orphans
	docker compose build --pull --no-cache

.PHONY: clean
clean:
	@echo "Backing up generated files to /tmp directory"
	mv .env config.mk docker-compose.yml $(shell mktemp -d)
