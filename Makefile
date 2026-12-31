DATA_DUMP_PATH=docker/dump
APP_UID ?= $(shell id -u)
APP_GID ?= $(shell id -g)

ENVREPLACE := deploy/scripts/envreplace
DEPLOY_CONF_DIR=deploy/conf
ENV_TEMPLATE=${DEPLOY_CONF_DIR}/.env.template
DYNAMIC_SETTINGS_PATH=docker/config/settings.json

ifneq ($(MAKECMDGOALS),resend-templates)
include config.mk
include .env
endif

override POM_PG_MAJOR := $(shell cat deploy/postgres-major)
DB_STORAGE_PATH ?= docker/data-pg$(POM_PG_MAJOR)
DB_DATA_PATH=$(DB_STORAGE_PATH)/$(POM_PG_MAJOR)/docker

.PHONY: db-status db-upgrade-plan db-upgrade-rehearse db-upgrade db-guard
db-status db-upgrade-plan db-upgrade-rehearse db-upgrade db-guard:
	@python3 deploy/scripts/db-upgrade.py $@

POM_SECRETS_ROOT ?= ./docker/secrets

.EXPORT_ALL_VARIABLES:
# Compose must read the release label written by release-version from .env.
unexport SHARED_RELEASE_VERSION

.DEFAULT_GOAL := help
.PHONY: help
help:
	@echo "make deploy | db-status | db-upgrade-plan | db-upgrade-rehearse | db-upgrade"

$(DB_STORAGE_PATH): | db-guard
	mkdir -p -m 0755 "$@"

$(DATA_DUMP_PATH):
	mkdir -p $(DATA_DUMP_PATH)

.PHONY: resend-templates
resend-templates:
	@python3 deploy/scripts/publish-resend-templates.py $(if $(filter 1,$(UPDATE)),--update)

.PHONY: secrets
secrets:
	sh deploy/scripts/secret-files prepare

.PHONY: migrate-secrets
migrate-secrets:
	sh deploy/scripts/secret-files migrate

.PHONY: backup
backup:
	sh deploy/scripts/database backup

.PHONY: restore
restore:
	sh deploy/scripts/database restore

.PHONY: grant-db-access
grant-db-access:
	sh deploy/scripts/database grant-access

.env: $(ENV_TEMPLATE)
	if [ ! -f .env ];  then \
		cp $(ENV_TEMPLATE) .env; \
	fi

.PHONY: release-version
release-version: .env
	$(ENVREPLACE) SHARED_RELEASE_VERSION $$(git describe --tags --abbrev=1) .env

docker-compose.yml: db-guard deploy/postgres-major base.yml $(DEPLOY_ENVIRONMENT).yml config.mk \
                    $(DB_STORAGE_PATH) $(DATA_DUMP_PATH) secrets release-version
	case "$(DEPLOY_ENVIRONMENT)" in \
	  dev|staging|prod) \
	    staging=$$(mktemp "$@.XXXXXX") || exit 1; \
	    trap 'rm -f "$$staging"' EXIT; \
	    docker compose -f base.yml -f "$(DEPLOY_ENVIRONMENT).yml" config --no-env-resolution > "$$staging" \
	      && python3 deploy/scripts/db-upgrade.py db-install "$$staging";; \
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
	sh deploy/scripts/database maintenance npm run $(if $(filter dev,$(DEPLOY_ENVIRONMENT)),initdb,initdb:prod)
	@if [ -n "$$DB_ADMIN_USER" ]; then sh deploy/scripts/database grant-access; fi

.PHONY: test-setup
test-setup: docker-compose.yml
	docker compose up -d --wait db redis
	sh deploy/scripts/database prepare-test

.PHONY: test
test: test-setup
	docker compose run --rm client npm run test:unit
	sh deploy/scripts/database maintenance npm run test

.PHONY: test-server
test-server: test-setup
	sh deploy/scripts/database maintenance npm run test

.PHONY: docker-clean
docker-clean:
	docker compose down --remove-orphans
	docker compose build --pull --no-cache

.PHONY: clean
clean:
	@echo "Backing up generated files to /tmp directory"
	mv .env config.mk docker-compose.yml $(shell mktemp -d)
