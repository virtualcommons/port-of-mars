"""Check PostgreSQL cutover boundaries without connecting to a host."""

import json
import os
import runpy
import shutil
import subprocess
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/db-upgrade.py"


@pytest.fixture
def staging(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("DEPLOY_ENVIRONMENT", "staging")
    monkeypatch.delenv("DB_STORAGE_PATH", raising=False)
    Path("docker-compose.yml").write_text("old")
    monkeypatch.delenv("COMPOSE_FILE", raising=False)
    Path("config.mk").write_text("DEPLOY_ENVIRONMENT=staging\n")
    Path(".env").write_text("DB_NAME=port_of_mars\n")
    Path("docker").mkdir()
    Path("backups/test").mkdir(parents=True)
    Path("backups/test/database.dump").touch()
    upgrade = runpy.run_path(str(SCRIPT))["upgrade"]
    calls = []

    def run(*cmd, **kwargs):
        calls.append(cmd)
        if "--no-env-resolution" in cmd:
            return "new"
        if cmd[0] == "make":
            return "Backup saved to backups/test"
        return ""

    upgrade.__globals__.update(
        run=run,
        major=lambda: "18"
        if Path("docker-compose.yml").read_text().strip() == "new"
        else "15",
        query=lambda _, sql: "0" if "pg_stat_activity" in sql else "t",
        check_idle=lambda: None,
        check_storage=lambda version: None,
        check_generated=lambda version: None,
        check_app=lambda: None,
        inventory=lambda _: "matching",
    )
    return upgrade, calls


def test_plan_and_rehearsal_do_not_stop_server(staging):
    upgrade, calls = staging
    upgrade("db-upgrade-plan")
    assert all(call[0] == "git" for call in calls)
    upgrade("db-upgrade-rehearse")
    assert not any("stop" in call for call in calls)
    assert not Path("docker/data-pg18").exists()
    assert not Path("docker/postgres.yml").exists()


def test_switch_and_repeat(staging):
    upgrade, calls = staging
    upgrade("db-upgrade")
    assert Path("docker-compose.yml").read_text().strip() == "new"
    assert Path("backups/test/docker-compose.yml").read_text() == "old"
    assert "COMPOSE_FILE" not in Path(".env").read_text()
    calls.clear()
    upgrade("db-upgrade")
    assert all(call[0] == "git" for call in calls)


@pytest.mark.parametrize("failure", ["compare", "switch", "wrong-cluster", "online"])
def test_rollback_boundary(staging, failure):
    upgrade, calls = staging
    if failure == "compare":
        upgrade.__globals__["inventory"] = lambda compose: tuple(compose)
    elif failure == "switch":
        upgrade.__globals__["major"] = lambda: "15"
    elif failure == "wrong-cluster":
        values = iter(["source", "source", "different"])
        upgrade.__globals__["inventory"] = lambda _: next(values)
    else:
        checks = iter([True, False])

        def check():
            if not next(checks):
                raise SystemExit("unhealthy")

        upgrade.__globals__["check_app"] = check
    with pytest.raises(SystemExit):
        upgrade("db-upgrade")
    assert ("docker", "compose", "start", "server") in calls
    assert Path("docker/data-pg18").exists() == (failure == "online")
    assert Path("docker-compose.yml").read_text().strip() == (
        "new" if failure == "online" else "old"
    )


def test_startup_retries_empty_http_response(monkeypatch):
    check = runpy.run_path(str(SCRIPT))["check_app"]

    def curl(*cmd):
        assert "--retry-all-errors" in cmd
        assert "--retry-max-time" in cmd
        return '{"isFreePlayEnabled": true}'

    monkeypatch.setitem(check.__globals__, "run", curl)
    check()


@pytest.mark.parametrize(
    "label", ["wrong-environment", "existing-data", "other-client"]
)
def test_preflight_blocks_unsafe_switch(staging, label):
    upgrade, calls = staging
    if label == "wrong-environment":
        Path("config.mk").write_text("DEPLOY_ENVIRONMENT=prod\n")
    elif label == "existing-data":
        Path("docker/data-pg18").mkdir()
    else:
        upgrade.__globals__["query"] = lambda _, sql: (
            "1" if "pg_stat_activity" in sql else "t"
        )
    with pytest.raises(SystemExit):
        upgrade("db-upgrade")
    assert not any(c[0] == "make" for c in calls)
    assert not Path("docker/postgres.yml").exists()
    if label == "other-client":
        assert ("docker", "compose", "start", "server") in calls
    else:
        assert not any("stop" in c for c in calls)


@pytest.mark.parametrize(
    "version,source,mount,suffix",
    [
        ("15", "docker/data", "/var/lib/postgresql/data/pgdata", ""),
        ("18", "docker/data-pg18", "/var/lib/postgresql", "/18/docker"),
    ],
)
def test_check_storage(version, source, mount, suffix):
    check = runpy.run_path(str(SCRIPT))["check_storage"]
    bind = dict(Type="bind", Source=str(Path(source).absolute()), Destination=mount)
    check.__globals__.update(
        run=lambda *cmd: json.dumps([bind]),
        query=lambda *args: mount + suffix,
    )
    check(version)
    bind["Source"] = "/wrong"
    with pytest.raises(SystemExit, match="Unexpected PostgreSQL"):
        check(version)


def test_rehearsal_does_not_mount_either_cluster():
    override = runpy.run_path(str(SCRIPT))["override"]
    assert "volumes: !override []" in override(rehearsal=True)
    assert "docker/data" not in override(rehearsal=True)
    assert "create_host_path: false" in override()


def test_rehearse_at_target_version(staging):
    upgrade, calls = staging
    upgrade.__globals__["major"] = lambda: "18"
    upgrade("db-upgrade-rehearse")
    assert any("pg_restore" in cmd[-1] for cmd in calls)
    assert not any("stop" in cmd for cmd in calls)


def test_deploy_rejects_legacy_cluster(staging):
    upgrade, _ = staging
    upgrade.__globals__["run"] = lambda *cmd: "db-container"
    with pytest.raises(SystemExit, match="major version"):
        upgrade.__globals__["guard"]()
    assert Path("docker-compose.yml").read_text() == "old"


def test_retire_override_only_after_matching_deploy(staging, monkeypatch):
    upgrade, _ = staging
    db = upgrade.__globals__
    db["major"] = lambda: "18"
    db["check_generated"] = runpy.run_path(str(SCRIPT))["check_generated"]
    monkeypatch.setenv("COMPOSE_FILE", db["LEGACY"])
    env = Path(".env")
    original = env.read_bytes()
    env.write_bytes(original + db["SELECT"])
    db["OVERRIDE"].write_text(
        db["override"]().replace(
            json.dumps(str(db["TARGET"].resolve())), "./docker/data-pg18"
        )
    )
    settings = dict(
        image="postgres:15",
        environment={"PGDATA": "/var/lib/postgresql/18/docker"},
        volumes=[
            dict(
                type="bind",
                source=str(db["TARGET"].resolve()),
                target="/var/lib/postgresql",
            )
        ],
    )
    db["run"] = lambda *cmd, **kw: json.dumps(
        dict(name="pom", services=dict(db=settings))
    )
    db["check_generated"].__globals__["run"] = db["run"]
    with pytest.raises(SystemExit, match="Compose does not select"):
        upgrade("db-upgrade")
    assert env.read_bytes() == original + db["SELECT"]
    settings["image"] = "postgres:18"
    upgrade("db-upgrade")
    assert env.read_bytes() == original


def test_refuse_downgrade(staging):
    upgrade, calls = staging
    upgrade.__globals__["major"] = lambda: "19"
    with pytest.raises(SystemExit, match="Unsupported"):
        upgrade("db-upgrade")
    assert not calls


def test_next_major_uses_separate_storage(staging):
    upgrade, calls = staging
    db = upgrade.__globals__
    db.update(
        MAJOR="19",
        IMAGE="postgres:19",
        TARGET=Path("docker/data-pg19"),
        major=lambda: "18",
    )
    assert db["storage"]("18")[0] == Path("docker/data-pg18")
    upgrade("db-upgrade-plan")
    assert not calls
    db["TARGET"] = Path("docker/data-pg18/subdir")
    with pytest.raises(SystemExit, match="separate"):
        upgrade("db-upgrade")
    assert not calls


@pytest.fixture
def compose(staging, monkeypatch):
    # Exercise actual Compose file discovery. No daemon or containers needed.
    if not shutil.which("docker"):
        pytest.skip("Docker Compose required")
    monkeypatch.delenv("COMPOSE_PROJECT_NAME", raising=False)
    db = runpy.run_path(str(SCRIPT))
    Path("docker-compose.yml").write_text(db["override"]())
    return db


@pytest.mark.parametrize(
    "override",
    [
        "    image: postgres:15-bookworm",
        "    environment: {PGDATA: /var/lib/postgresql/other}",
        "    volumes: !override [./wrong:/var/lib/postgresql]",
        "    volumes: [./wrong:/var/lib/postgresql/18/docker]",
    ],
)
def test_effective_override_blocks_install(compose, override):
    generated = Path("docker-compose.yml")
    candidate = Path("candidate.yml")
    generated.rename(candidate)
    generated.write_text("previous")
    Path("docker-compose.override.yml").write_text(
        "services:\n  db:\n" + override + "\n"
    )
    with pytest.raises(SystemExit, match="Compose does not select"):
        compose["install_generated"](candidate)
    assert generated.read_text() == "previous"


def test_retirement_checks_default_compose_discovery(compose, monkeypatch):
    monkeypatch.setenv("COMPOSE_FILE", compose["LEGACY"])
    env = Path(".env")
    original = env.read_bytes()
    env.write_bytes(original + compose["SELECT"])
    compose["OVERRIDE"].write_text(compose["override"]())
    hidden = Path("docker-compose.override.yml")
    hidden.write_text("services:\n  db:\n    image: postgres:15-bookworm\n")
    compose["check_generated"]("18")
    with pytest.raises(SystemExit, match="Compose does not select"):
        compose["adopt_existing"]()
    assert env.read_bytes() == original + compose["SELECT"]
    hidden.unlink()
    compose["adopt_existing"]()
    assert env.read_bytes() == original


def test_interrupted_restore_can_retry_without_deleting_data(staging):
    upgrade, calls = staging
    db = upgrade.__globals__
    run = db["run"]

    def interrupted(*cmd, **kwargs):
        if "pg_restore" in cmd[-1]:
            (scratch,) = Path("docker").glob(".data-pg18.upgrade-*")
            (scratch / "sentinel").write_text("partial")
            raise KeyboardInterrupt
        return run(*cmd, **kwargs)

    db["run"] = interrupted
    with pytest.raises(KeyboardInterrupt):
        upgrade("db-upgrade")
    assert not db["TARGET"].exists()
    assert ("docker", "compose", "start", "server") in calls
    db["run"] = run
    upgrade("db-upgrade")
    assert db["TARGET"].is_dir()
    (scratch,) = Path("docker").glob(".data-pg18.upgrade-*")
    assert (scratch / "sentinel").read_text() == "partial"


def test_make_deploy_stops_before_pull_on_wrong_image(compose, tmp_path):
    root = SCRIPT.parents[2]
    for file in ("Makefile", "base.yml", "staging.yml"):
        shutil.copy(root / file, tmp_path)
    shutil.copytree(root / "deploy", tmp_path / "deploy")
    Path("docker-compose.yml").unlink()
    Path("docker-compose.override.yml").write_text(
        "services:\n  db:\n    image: postgres:15\n"
    )
    shutil.copy("deploy/conf/.env.template", ".env")
    # Limit the Docker CLI to config only, even if the guard regresses.
    docker = shutil.which("docker")
    stub = tmp_path / "docker-cli"
    stub.mkdir()
    fake = stub / "docker"
    fake.write_text(f"""#!/bin/sh
case " $* " in
  *" config "*) exec "{docker}" "$@" ;;
  *) touch unexpected-command; exit 1 ;;
esac
""")
    fake.chmod(0o755)
    result = subprocess.run(
        ["make", "deploy", "POM_NEW_DATABASE=1", "ENVREPLACE=true"],
        env=dict(os.environ, PATH=f"{stub}:{os.environ['PATH']}"),
        capture_output=True,
        text=True,
    )
    assert result.returncode != 0
    assert "Compose does not select" in result.stderr, result.stderr
    assert not Path("unexpected-command").exists()
    assert not Path("docker-compose.yml").exists()
