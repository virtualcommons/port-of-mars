"""Manage PostgreSQL from the current Port of Mars release."""

import fcntl
import json
import os
import signal
import subprocess
import sys
import tempfile
from contextlib import contextmanager
from pathlib import Path

ENV = Path(".env")
MAJOR = (Path(__file__).resolve().parents[1] / "postgres-major").read_text().strip()
TARGET = Path(os.environ.get("DB_STORAGE_PATH", f"docker/data-pg{MAJOR}"))
GENERATED = Path("docker-compose.yml")
LEGACY = "docker-compose.yml:docker/postgres.yml"
OVERRIDE = Path("docker/postgres.yml")
SELECT = b"COMPOSE_FILE=docker-compose.yml:docker/postgres.yml\n"
COMPOSE = ["docker", "compose"]
IMAGE = f"postgres:{MAJOR}"


def report(*args):
    # Losing the SSH client must not interrupt cutover or rollback.
    try:
        print(*args, flush=True)
    except BrokenPipeError:
        with open(os.devnull, "w") as sink:
            os.dup2(sink.fileno(), sys.stdout.fileno())


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def run(*cmd, sql=None, source=None, env=None):
    result = subprocess.run(
        cmd, input=sql, stdin=source, env=env, stdout=subprocess.PIPE, check=True
    )
    return result.stdout.decode().strip()


def query(compose, sql):
    return run(
        *compose,
        "exec",
        "-T",
        "db",
        "sh",
        "-ec",
        'exec psql -XAtq -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
        sql=sql.encode(),
    )


def inventory(compose):
    return query(
        compose,
        r"""
        SELECT format('SELECT %L, count(*) FROM %I.%I', relname, schemaname, relname)
          FROM pg_stat_user_tables ORDER BY schemaname, relname \gexec
        SELECT format('SELECT %L, last_value, is_called FROM %I.%I',
                      sequencename, schemaname, sequencename)
          FROM pg_sequences ORDER BY schemaname, sequencename \gexec
        SELECT id, timestamp, name FROM public.migrations ORDER BY id;
        SELECT extname FROM pg_extension ORDER BY extname;
    """,
    )


def check_idle():
    require(
        query(COMPOSE, 'SELECT count(*) FROM game WHERE "dateFinalized" IS NULL')
        == "0",
        "Unfinished games found. Check the server before scheduling downtime.",
    )
    connections = run(
        *COMPOSE,
        "exec",
        "-T",
        "server",
        "node",
        "-e",
        """
        const fs = require('fs')
        console.log(['tcp','tcp6'].flatMap(name =>
          fs.readFileSync('/proc/net/'+name,'utf8').split('\\n')
        ).filter(line => /:0A07\\s+\\S+\\s+01\\s/.test(line)).length)
    """,
    )
    require(connections == "0", "Server has connected clients. Retry between games.")


def write_atomic(path, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(content)
            tmp.close()
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def override(*, rehearsal=False, directory=None):
    config = f"""services:
  db:
    image: {IMAGE}
    environment:
      PGDATA: /var/lib/postgresql/{MAJOR}/docker
"""
    if rehearsal:
        return config + "    volumes: !override []\n"
    return (
        config
        + f"""    volumes: !override
      - type: bind
        source: {json.dumps(str((directory or TARGET).resolve()))}
        target: /var/lib/postgresql
        bind:
          create_host_path: false
"""
    )


def check_app():
    data = run(
        "curl",
        "-fsS",
        "--retry",
        "10",
        "--retry-all-errors",
        "--retry-max-time",
        "45",
        "--retry-delay",
        "1",
        "--max-time",
        "5",
        "http://127.0.0.1:2567/status",
    )
    require(
        "isFreePlayEnabled" in json.loads(data),
        "Unexpected application status response.",
    )


def major():
    return query(COMPOSE, "SELECT current_setting('server_version_num')::int / 10000")


def storage(version):
    if version == "15":
        return Path("docker/data"), "/var/lib/postgresql/data/pgdata", ""
    source = (
        TARGET
        if version == MAJOR
        else Path(os.environ.get("DB_SOURCE_STORAGE_PATH", f"docker/data-pg{version}"))
    )
    return source, "/var/lib/postgresql", f"/{version}/docker"


def check_storage(version, *, stopped=None):
    source, mount, data = storage(version)
    container = stopped or run(*COMPOSE, "ps", "-q", "db")
    mounts = json.loads(
        run("docker", "inspect", "--format", "{{json .Mounts}}", container)
    )
    require(
        any(
            m["Type"] == "bind"
            and m["Source"] == str(source.resolve())
            and m["Destination"] == mount
            for m in mounts
        )
        and (stopped or query(COMPOSE, "SHOW data_directory") == mount + data),
        f"Unexpected PostgreSQL {version} storage. Expected {source}.",
    )


@contextmanager
def isolated_database(preview):
    directory = None
    if not preview:
        TARGET.parent.mkdir(parents=True, exist_ok=True)
        directory = Path(
            tempfile.mkdtemp(prefix=f".{TARGET.name}.upgrade-", dir=TARGET.parent)
        )
        directory.chmod(0o755)
        report("Restoring into", directory)
    project = f"pom-upgrade-{os.getpid()}"
    config = Path(f"backups/{project}.yml")
    config.parent.mkdir(exist_ok=True)
    content = override(rehearsal=preview, directory=directory)
    # The generated Compose file pins the application network by name.
    content += f"networks:\n  default:\n    name: {project}\n"
    config.write_text(content)
    candidate = COMPOSE + [
        "-p",
        project,
        "-f",
        "docker-compose.yml",
        "-f",
        str(config),
    ]
    try:
        run(*candidate, "up", "-d", "--wait", "--wait-timeout", "120", "db")
        yield candidate, directory
    finally:
        run(*candidate, "down", "--volumes")
        config.unlink()


def restore_backup(candidate):
    backup = run("make", "--no-print-directory", "-s", "backup").rpartition("\n")[-1]
    require(
        backup.startswith("Backup saved to backups/"),
        "Check make backup output.",
    )
    archive = Path(backup.split()[-1]) / "database.dump"
    report(f"Restoring {archive} in isolation.")
    with archive.open("rb") as dump:
        run(
            *candidate,
            "exec",
            "-T",
            "db",
            "sh",
            "-ec",
            'exec pg_restore -1 -e -O -x -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
            source=dump,
        )
    run(
        *candidate,
        "exec",
        "-T",
        "db",
        "sh",
        "-ec",
        'vacuumdb --analyze-only -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
    )
    expected = inventory(COMPOSE)
    require(
        expected == inventory(candidate),
        "Restore differs from source. Check for concurrent writes.",
    )
    report("Table counts, sequences, migrations and extensions match.")
    return archive, expected


def environment():
    name = os.environ["DEPLOY_ENVIRONMENT"]
    require(name in ("dev", "staging", "prod"), "Run ./configure first.")
    require(
        f"DEPLOY_ENVIRONMENT={name}" in Path("config.mk").read_text().splitlines(),
        "Environment differs from config.mk.",
    )
    return name


def check_selector():
    selector = os.environ.get("COMPOSE_FILE", "")
    if selector:
        require(
            selector == LEGACY
            and MAJOR == "18"
            and environment() == "staging"
            and SELECT.strip() in ENV.read_bytes().splitlines()
            and OVERRIDE.read_text()
            == override().replace(
                json.dumps(str(TARGET.resolve())), "./docker/data-pg18"
            )
            and TARGET.resolve() == Path("docker/data-pg18").resolve(),
            "Unexpected Compose override. Inspect before continuing.",
        )
    return bool(selector)


def guard():
    """Reject a different cluster before Make regenerates the Compose file."""
    name = environment()
    check_selector()
    container = GENERATED.exists() and run(*COMPOSE, "ps", "-a", "-q", "db")
    if not container:
        require(
            name == "dev" or os.environ.get("POM_NEW_DATABASE") == "1",
            "No managed database. For first installation only, use "
            "make initialize POM_NEW_DATABASE=1.",
        )
        require(
            not Path("docker/data").exists() or TARGET.exists(),
            "Legacy database found. Restore or upgrade it before deploying.",
        )
        return
    if name == "dev" and not run(*COMPOSE, "ps", "-q", "db"):
        require(
            run("docker", "inspect", "--format", "{{.Config.Image}}", container)
            == IMAGE,
            "Check the stopped development database before deploying.",
        )
        check_storage(MAJOR, stopped=container)
        return
    require(
        major() == MAJOR, "PostgreSQL major version differs. Run make db-upgrade-plan."
    )
    check_storage(MAJOR)


def validate_database(config, version):
    db = config["services"]["db"]
    source, mount, suffix = storage(version)
    data = mount + suffix
    # A second mount under the root could hide part of the verified cluster.
    volumes = [
        v
        for v in db.get("volumes", [])
        if v["target"] == mount or v["target"].startswith(mount + "/")
    ]
    image = db["image"]
    require(
        (
            image == IMAGE
            if version == MAJOR
            else image.split("-", 1)[0].split(".", 1)[0] == f"postgres:{version}"
        )
        and db.get("environment", {}).get("PGDATA") == data
        and len(volumes) == 1
        and volumes[0].get("type") == "bind"
        and volumes[0]["target"] == mount
        and volumes[0]["source"] == str(source.resolve()),
        f"Compose does not select PostgreSQL {version} at {source} with PGDATA={data}. "
        "Check the generated file and any automatic overrides.",
    )


def check_generated(version, *, without_selector=None):
    # Explicit -f suppresses discovery of compose.yaml and automatic overrides.
    generated = json.loads(
        run(*COMPOSE, "-f", str(GENERATED), "config", "--format", "json")
    )
    validate_database(generated, version)
    args = []
    env = os.environ.copy()
    if without_selector is not None:
        env.pop("COMPOSE_FILE", None)
        args = ["--env-file", str(without_selector)]
    effective = json.loads(run(*COMPOSE, *args, "config", "--format", "json", env=env))
    validate_database(effective, version)
    require(generated["name"] == effective["name"], "Compose project name changed.")


def install_generated(candidate):
    # Resolve from the real filename so automatic overrides are included.
    original = GENERATED.read_bytes() if GENERATED.exists() else None
    candidate.replace(GENERATED)
    try:
        check_generated(MAJOR)
    except BaseException:
        if original is None:
            GENERATED.unlink()
        else:
            write_atomic(GENERATED, original)
        raise


def adopt_existing():
    require(not ENV.is_symlink(), "Expected a regular .env file.")
    original = ENV.read_bytes()
    proposed = b"".join(
        line
        for line in original.splitlines(keepends=True)
        if line.strip() != SELECT.strip()
    )
    # Make exports COMPOSE_FILE from .env. Simulate a new invocation without it
    # before touching the live selector, including Compose's default file search.
    with tempfile.NamedTemporaryFile(dir=ENV.parent) as candidate:
        candidate.write(proposed)
        candidate.flush()
        check_generated(MAJOR, without_selector=candidate.name)
    require(ENV.read_bytes() == original, ".env changed during validation.")
    write_atomic(ENV, proposed)
    report("Retired the staging COMPOSE_FILE setting. No services restarted.")


def require_unused_target():
    require(
        not TARGET.exists() and not TARGET.is_symlink(),
        f"Existing target {TARGET}. Check the running mount and backup before "
        "moving an inactive cluster aside. No data was removed.",
    )


def upgrade(action):
    require(
        action in ("db-status", "db-upgrade-plan", "db-upgrade-rehearse", "db-upgrade"),
        "Unknown database command.",
    )
    name = environment()
    version = major()
    report(
        f"{name} | PostgreSQL {version} | target {IMAGE} | {TARGET}",
        query(
            COMPOSE,
            """SELECT current_database(),
               pg_size_pretty(pg_database_size(current_database())),
               count(*) || ' migrations' FROM migrations""",
        ),
    )
    if action == "db-status":
        report("Running server:", query(COMPOSE, "SHOW server_version"))
        report("Running data directory:", query(COMPOSE, "SHOW data_directory"))
        report("Compose images:", run(*COMPOSE, "config", "--images"))
        return
    require(name in ("staging", "prod"), "Use a staging or prod checkout.")
    require(
        int(MAJOR) >= 18 and (version == "15" or 18 <= int(version) <= int(MAJOR)),
        "Unsupported PostgreSQL upgrade path.",
    )
    legacy = check_selector()
    check_storage(version)
    check_app()
    preview = action == "db-upgrade-rehearse"
    if version == MAJOR and not preview:
        if legacy:
            if action == "db-upgrade":
                adopt_existing()
            else:
                report("Run make db-upgrade to retire the staging Compose override.")
        else:
            check_generated(version)
            report(f"Already running PostgreSQL {MAJOR}. No changes.")
        return

    if version != MAJOR:
        check_generated(version)
        source = storage(version)[0].resolve()
        require(
            source not in TARGET.resolve().parents,
            "Choose separate source and target storage roots.",
        )
        require(not legacy, "Retire the legacy override before upgrading.")
        require_unused_target()
    original = GENERATED.read_bytes()
    require(
        query(
            COMPOSE,
            """
        SELECT EXISTS (SELECT FROM public.migrations)
           AND (SELECT count(*) FROM pg_roles WHERE rolname !~ '^pg_') = 1
           AND (SELECT count(*) FROM pg_database WHERE NOT datistemplate
                AND datname NOT IN ('postgres',current_database())) = 0
           AND NOT EXISTS (SELECT FROM pg_prepared_xacts)
           AND NOT EXISTS (SELECT FROM pg_replication_slots);
    """,
        )
        == "t",
        "Review migrations, roles, databases, prepared transactions and slots.",
    )
    if not preview:
        check_idle()
    if action == "db-upgrade-plan":
        report("Run make db-upgrade-rehearse, then make db-upgrade between games.")
        return
    if not preview:
        require(not run("git", "status", "--porcelain"), "Clean the checkout first.")
    report("Preparing", IMAGE)
    run("docker", "pull", IMAGE)
    stopped = switched = started = False
    promoted = None
    try:
        with isolated_database(preview) as (candidate, directory):
            if not preview:
                check_idle()
                report("Stopping the server for the final backup.")
                stopped = True
                run(*COMPOSE, "stop", "server")
                require(
                    query(
                        COMPOSE,
                        """SELECT count(*) FROM pg_stat_activity
                        WHERE backend_type='client backend'
                          AND pid<>pg_backend_pid()""",
                    )
                    == "0",
                    "Other clients still connected.",
                )
            archive, expected = restore_backup(candidate)
        if preview:
            report("Rehearsal passed. Application stayed online.")
            return
        require(
            GENERATED.read_bytes() == original, "Compose file changed during upgrade."
        )
        rendered = run(
            *COMPOSE,
            "-f",
            "base.yml",
            "-f",
            f"{name}.yml",
            "config",
            "--no-env-resolution",
        )
        saved = archive.parent / GENERATED.name
        write_atomic(saved, original)
        report("Original Compose configuration saved to", saved)
        require_unused_target()
        candidate_stat = directory.stat()
        directory.rename(TARGET)
        promoted = candidate_stat
        write_atomic(GENERATED, rendered.encode() + b"\n")
        switched = True
        check_generated(MAJOR)
        report("Switching to the verified cluster.")
        run(*COMPOSE, "up", "-d", "--wait", "--wait-timeout", "120", "db")
        require(major() == MAJOR, f"PostgreSQL {MAJOR} did not start.")
        check_storage(MAJOR)
        require(inventory(COMPOSE) == expected, "Active cluster differs from restore.")
        started = True
        run(*COMPOSE, "start", "server")
        check_app()
        report(
            f"PostgreSQL {MAJOR} online. Local /status passed. Retained {source} and",
            archive,
        )
    except BaseException:
        if started:
            report(f"Check PostgreSQL {MAJOR} for new writes before rollback.")
        elif stopped:
            report(f"Restoring PostgreSQL {version} and restarting the server.")
            if switched:
                write_atomic(GENERATED, original)
                check_generated(version)
                run(*COMPOSE, "up", "-d", "--wait", "--wait-timeout", "120", "db")
            require(major() == version, "Check the original cluster before restarting.")
            check_storage(version)
            run(*COMPOSE, "start", "server")
            check_app()
            if (
                promoted
                and os.path.samestat(promoted, TARGET.lstat())
                and not directory.exists()
            ):
                TARGET.rename(directory)
        if not started and not preview:
            report(
                "Check any .upgrade- directories next to",
                TARGET,
                "before cleanup. Keep existing clusters until verified.",
            )
        raise


if __name__ == "__main__":
    os.umask(0o077)
    signal.signal(signal.SIGHUP, signal.SIG_IGN)
    try:
        if sys.argv[1] == "db-guard":
            guard()
        elif sys.argv[1] == "db-install":
            install_generated(Path(sys.argv[2]))
        else:
            with Path("config.mk").open() as lock:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                upgrade(sys.argv[1])
    except BlockingIOError:
        sys.exit("Another database operation is running.")
    except subprocess.CalledProcessError as exc:
        sys.exit(f"{exc.cmd[0]} failed with exit code {exc.returncode}.")
