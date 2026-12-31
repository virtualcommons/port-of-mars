# port-of-mars

[![Build/Test Docker Image CI](https://github.com/virtualcommons/port-of-mars/actions/workflows/docker-ci.yml/badge.svg)](https://github.com/virtualcommons/port-of-mars/actions/workflows/docker-ci.yml) <!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-12-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END --> 

[![](https://dcbadge.vercel.app/api/server/AFEtAJZfEM)](https://discord.gg/AFEtAJZfEM)


## About

[Port of Mars](https://interplanetary.asu.edu/port-of-mars) is an interdisciplinary research project sponsored by [Arizona State University's](https://www.asu.edu) [Interplanetary Initiative](https://interplanetary.asu.edu/). Its original incarnation was designed and implemented as a physical card game for 5 players. We are developing a digital version of the Port of Mars game to serve as a scalable research testbed for studying collective action.

If you'd like to get involved, please [let us know!](https://complexity.asu.edu/contact)

## Build the Codebase

### Development Setup

These instructions are intended for Linux / MacOS (less tested on MacOS; please submit an issue or PR if you encounter any problems) and assume you have recent versions of [Docker](https://docs.docker.com/engine/install/#server) and [Docker Compose](https://docs.docker.com/compose/install/) installed on your system (you may also need to install [make](https://www.gnu.org/software/make/)).

https://github.com/virtualcommons/port-of-mars/wiki/Developer-Documentation

Run `./configure dev` as the user who owns the checkout and its key files, then run `make deploy`. In development, deploy creates the application database when needed, runs pending migrations, and adds missing fixtures and the initial freeplay round. Repeat deploys preserve existing fixture rows and freeplay rounds. `make initialize` runs just the database setup after building the images.

New development databases use `docker/data-pg18/`. Before moving an older development database, run `make backup` with the old configuration. Keep the old data directory, initialize a separate development checkout on PostgreSQL 18 and follow the restore instructions below.

Source edits are visible in the running dev containers. Run `make deploy` after changing dependency manifests or build configuration so the images pick up those changes.

Use `docker compose logs -f client server` to follow application logs and `docker compose exec server npm run sql` to open the PostgreSQL shell.

If you find any errors in this documentation please [let us know!](https://github.com/virtualcommons/port-of-mars/issues/new)

### PostgreSQL operations

The release selects the PostgreSQL major version in [deploy/postgres-major](deploy/postgres-major). Development, staging and production use the same Compose definition. Set `DB_STORAGE_PATH` in the host's `.env` to mount an existing PostgreSQL 18 storage root such as `/srv/databases/postgresql`. The data directory is `18/docker` under that root. The default root is `docker/data-pg18`.

Use Python 3 and Docker Compose with support for `!override`. Run these commands from the configured application checkout. The infrastructure Just commands also take the remote deployment lock.

| Command | Effect |
| --- | --- |
| `make db-status` | Show the running server, database size, migrations and configured images. |
| `make db-upgrade-plan` | Check storage and report the next action without changing the database. |
| `make db-upgrade-rehearse` | Restore a fresh backup into a disposable container on a separate network, even on 18. The app stays online. |
| `make db-upgrade` | Apply the upgrade between games. On 18 this retires the verified legacy staging selector or reports no changes. |

Ordinary deploys check the running major version and mount before regenerating Compose. Before pulling images or starting services, Make checks the generated file and Docker Compose’s effective configuration, including automatic overrides. A mismatch in image, data directory or storage mount restores the previous file and stops deployment. For a **new** staging or production installation only, use `make initialize POM_NEW_DATABASE=1`. If the existing database is stopped, start it with its verified original configuration first.

The automatic upgrade handles a single application database and role. It recognizes the PostgreSQL 15 `docker/data` layout and the versioned layout from 18 onward. For a later major upgrade with custom paths, set `DB_SOURCE_STORAGE_PATH` to the existing 18+ root and `DB_STORAGE_PATH` to a separate unused directory. Rehearse each new version on staging before production.

Check out the new release while keeping the existing generated Compose file. Rehearse first. Concurrent writes can cause comparison failures. Close access to new players before applying. The upgrade checks for games and clients, stops the server, takes a final backup and verifies table counts, sequence state, migrations and extensions before and after switching. Check `/status` and play a test game before reopening access.

The upgrade keeps the original cluster and saves its Compose file alongside the final dump. Failures before application restart trigger an attempt to resume on the original cluster. After restart, stop writes and reconcile new data before restoring the saved Compose file and starting the old database.

**Recovery after an interruption**

The upgrade restores into a separate directory such as `docker/.data-pg18.upgrade-<id>`. The command moves that directory into place only after verification. If the restore fails, a retry uses a fresh directory. Treat partial restores as sensitive backups.

After a disconnect, check `docker compose ps`, `make db-status` and the database container’s bind mounts before retrying. Confirm the temporary project has stopped. If the final target already exists, the command refuses to overwrite it. Verify the original cluster is serving, check the backup and confirm no container uses the target before moving an inactive directory aside. Keep both clusters if the switch may have accepted writes.

For staging already on 18 with the earlier `docker/postgres.yml` override, deploy this release first. `make db-upgrade` checks the generated configuration, previews Compose discovery without the selector and removes the legacy `COMPOSE_FILE` line from `.env` without restarting services. Keep the old override file for recovery. Older releases may select a different database. Check the mount and image before any rollback.

### Deployment secrets

Compose reads host credentials from `docker/secrets/` and mounts them under `/run/secrets/`. Set `POM_SECRETS_ROOT` in `config.mk` to use a dedicated directory elsewhere under `docker/` or an absolute path outside the checkout. Run Make as the deployment user who owns the secret files and whose UID the server container runs as. `make secrets` sets the directory to `0700` and the credential files to `0600`.

Keep `GOOGLE_CLIENT_ID` in `.env`. Put the Google client secret in `google_client_secret` and the Mailgun key in `mail_api_key` under the secrets directory. `make secrets` creates empty files for these provider credentials on fresh installs. Deployment settings live in `docker/config/settings.json`.

Use separate Google OAuth credentials, session signing keys, and email sending keys for staging and production. For Mailgun, use a Domain Sending Key for `mg.comses.net`. For Resend, use a sending-only key restricted to the deployment's verified sender domain.

On an existing host with `keys/`, run `make migrate-secrets` from the project root before deploying the updated Compose configuration. The target moves the credential files, including `.pgpass`, and moves `settings.json` separately. It stops if a destination already exists and leaves unrelated files in the legacy directory. Run `make deploy` afterward so Compose recreates containers with the new mounts. In development, this also runs the usual database bootstrap.

### Backup and restore

Run `make backup` while the database service is up. It prints the backup directory, which contains `database.dump` and, when present, `settings.json`. Store backups in encrypted, access-controlled storage because the database contains participant and account data. Keep `.env`, `config.mk`, and credentials in a separate protected recovery location. Older backups may contain credential copies. Keep any exports needed from `docker/dump/` separately.

Run the following on the restore host with its database service up. Use a backup from a trusted source.

```sh
make restore BACKUP=backups/2026-12-10_120000.AbCdEf RESTORE_DB=port_of_mars_restored
```

You can also pass a `database.dump` or legacy `.sql` file directly as `BACKUP`. A legacy SQL file may require the original PostgreSQL roles on the restore host. Restore requires a new database name and refuses to replace an existing database. It leaves the application's database selection and `settings.json` in place. After checking the restored data, set `DB_NAME` to the restored database when ready to switch over. Copy the saved `settings.json` to `docker/config/settings.json` separately if needed.

### Scoped PostgreSQL access

For a new PostgreSQL deployment, set distinct `DB_ADMIN_USER` and `DB_USER` values in `.env` before initializing the cluster. `make secrets` prepares `pom_db_admin_password` for the PostgreSQL administrator and `pom_db_password` for the app login. The running server only mounts its application password. `make backup` and `make restore` use the administrator inside the database container. Leave `DB_ADMIN_USER` blank to retain the existing single-role setup.

Create the application login from an administrator `psql` session using `CREATE ROLE <DB_USER> LOGIN`. Set its password interactively with `\password <DB_USER>` to the value in `pom_db_password`. After restoring, run `make grant-db-access DB_NAME=<restored-database>` to grant the runtime role access to tables and sequences. `make initialize` applies those grants after bootstrapping a fresh configured database. The administrator owns the database objects so it can run migrations. Rotate a role's password in PostgreSQL and update its host secret together. Also update `.pgpass` when rotating the application password.

Rehearse a PostgreSQL migration after the Vue merge on a fresh cluster with scoped roles. Restore a backup into a new database, check data and sequences, run the app against the restore, and verify that the runtime login cannot create schema objects. Keep the original cluster available for rollback during cutover.

### Transactional email with Resend

Staging and production can use Resend for verification emails and tournament reminders. Development and tests use in-memory email. Roll out on staging first. `EMAIL_PROVIDER=mailgun` selects the existing transport during the transition.

1. [Verify `portofmars.asu.edu` in Resend](https://resend.com/docs/add-a-domain) with the ASU DNS administrator. Port of Mars sends as `Port of Mars <noreply@portofmars.asu.edu>` and sets `portmars@asu.edu` as Reply-To. `RESEND_FROM` can override the sender if needed.
2. Publish the two [checked-in templates](deploy/templates/resend) from the project root. The script prompts for a full-access Resend key without echoing it and prints the staging `.env` entries. It also accepts `RESEND_API_KEY` from the environment. Keep this publishing key separate from the staging app's sending-only key.

   ```sh
   make resend-templates
   ```

   To publish reviewed copy changes, edit the HTML or the subjects in [the publisher](deploy/scripts/publish-resend-templates.py) and run `make resend-templates UPDATE=1`. Resend publishes the copy under the existing IDs, so Port of Mars picks it up without a deploy. The default invocation reuses existing published templates. Keep the variable names below when editing the templates or publishing them in the dashboard.

   | Template | Subject | Variables | Staging `.env` entry |
   | --- | --- | --- | --- |
   | Port of Mars verification | [Port of Mars] Verify your email | `RECIPIENT_EMAIL`, `VERIFICATION_URL` | `RESEND_VERIFICATION_TEMPLATE_ID` |
   | Port of Mars tournament reminder | [Port of Mars] Upcoming tournament launch | `USERNAME`, `LAUNCH_TIME`, `TOURNAMENT_URL` | `RESEND_TOURNAMENT_REMINDER_TEMPLATE_ID` |

3. [Create a sending-only key](https://resend.com/docs/dashboard/api-keys/introduction) restricted to `portofmars.asu.edu`. Put the raw key in `docker/secrets/resend_api_key` or under the configured `POM_SECRETS_ROOT`. Set the two template IDs and `EMAIL_PROVIDER=resend` in staging’s `.env`, then run `make deploy` to build the updated server and apply the secret mount.
4. On staging, send a verification email and trigger a reminder for a test tournament signup. Check both messages for resolved variables and working links, and confirm delivery in the Resend dashboard.

## Contributors

Thanks to all the contributors to this project! [emoji key](https://allcontributors.org/docs/en/emoji-key)

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/cpritcha"><img src="https://avatars0.githubusercontent.com/u/4530298?v=4?s=100" width="100px;" alt="cpritcha"/><br /><sub><b>cpritcha</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/issues?q=author%3Acpritcha" title="Bug reports">🐛</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=cpritcha" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=cpritcha" title="Documentation">📖</a> <a href="#maintenance-cpritcha" title="Maintenance">🚧</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=cpritcha" title="Tests">⚠️</a> <a href="https://github.com/virtualcommons/port-of-mars/pulls?q=is%3Apr+reviewed-by%3Acpritcha" title="Reviewed Pull Requests">👀</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://www.linkedin.com/in/chrstngyn/"><img src="https://avatars0.githubusercontent.com/u/8737685?v=4?s=100" width="100px;" alt="Christine Nguyễn"/><br /><sub><b>Christine Nguyễn</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/issues?q=author%3Achrstngyn" title="Bug reports">🐛</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=chrstngyn" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=chrstngyn" title="Documentation">📖</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=chrstngyn" title="Tests">⚠️</a> <a href="#design-chrstngyn" title="Design">🎨</a> <a href="https://github.com/virtualcommons/port-of-mars/pulls?q=is%3Apr+reviewed-by%3Achrstngyn" title="Reviewed Pull Requests">👀</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://adelerium.dev"><img src="https://avatars2.githubusercontent.com/u/43051098?v=4?s=100" width="100px;" alt="Lorenzo Faivre"/><br /><sub><b>Lorenzo Faivre</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=lfaivre" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=lfaivre" title="Documentation">📖</a> <a href="#design-lfaivre" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://nmoran.com"><img src="https://avatars0.githubusercontent.com/u/31869062?v=4?s=100" width="100px;" alt="Nick Moran"/><br /><sub><b>Nick Moran</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=nick-moran" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=nick-moran" title="Documentation">📖</a> <a href="#design-nick-moran" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://complexity.asu.edu"><img src="https://avatars0.githubusercontent.com/u/22534?v=4?s=100" width="100px;" alt="A Lee"/><br /><sub><b>A Lee</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/issues?q=author%3Aalee" title="Bug reports">🐛</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=alee" title="Code">💻</a> <a href="#maintenance-alee" title="Maintenance">🚧</a> <a href="https://github.com/virtualcommons/port-of-mars/pulls?q=is%3Apr+reviewed-by%3Aalee" title="Reviewed Pull Requests">👀</a> <a href="#projectManagement-alee" title="Project Management">📆</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/connor4410"><img src="https://avatars2.githubusercontent.com/u/65049616?v=4?s=100" width="100px;" alt="connor4410"/><br /><sub><b>connor4410</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/issues?q=author%3Aconnor4410" title="Bug reports">🐛</a> <a href="#userTesting-connor4410" title="User Testing">📓</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/tsommer2"><img src="https://avatars0.githubusercontent.com/u/65748677?v=4?s=100" width="100px;" alt="tsommer2"/><br /><sub><b>tsommer2</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/issues?q=author%3Atsommer2" title="Bug reports">🐛</a> <a href="#userTesting-tsommer2" title="User Testing">📓</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="http://colyseus.io"><img src="https://avatars3.githubusercontent.com/u/130494?v=4?s=100" width="100px;" alt="Endel Dreyer"/><br /><sub><b>Endel Dreyer</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=endel" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/sgfost"><img src="https://avatars.githubusercontent.com/u/46429375?v=4?s=100" width="100px;" alt="sgfost"/><br /><sub><b>sgfost</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=sgfost" title="Code">💻</a> <a href="#design-sgfost" title="Design">🎨</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=sgfost" title="Tests">⚠️</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=sgfost" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Tkawamura02"><img src="https://avatars.githubusercontent.com/u/86638759?v=4?s=100" width="100px;" alt="Tiffany Kawamura"/><br /><sub><b>Tiffany Kawamura</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=Tkawamura02" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=Tkawamura02" title="Documentation">📖</a> <a href="#design-Tkawamura02" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/saachibm"><img src="https://avatars.githubusercontent.com/u/123594505?v=4?s=100" width="100px;" alt="saachibm"/><br /><sub><b>saachibm</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=saachibm" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=saachibm" title="Documentation">📖</a> <a href="#design-saachibm" title="Design">🎨</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/sabrinanel3"><img src="https://avatars.githubusercontent.com/u/66537526?v=4?s=100" width="100px;" alt="sabrinanel3"/><br /><sub><b>sabrinanel3</b></sub></a><br /><a href="https://github.com/virtualcommons/port-of-mars/commits?author=sabrinanel3" title="Code">💻</a> <a href="https://github.com/virtualcommons/port-of-mars/commits?author=sabrinanel3" title="Documentation">📖</a> <a href="#design-sabrinanel3" title="Design">🎨</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->
