# TaskFlow security boundaries

## Local access

Keep development and built servers on 127.0.0.1. Do not use port forwarding or public tunnels. Cookies are host-scoped and can reach other loopback ports. Use a dedicated profile and trusted local services only. Set TASKFLOW_ORIGIN to the exact trusted origin when changing the default port. The app ignores forwarding headers. See the [independent review](../specs/001-authentication-authorization/security-review.md).

Health stays public. Other data requires an active server session and project membership. Changes require the configured Origin, JSON, the request header and a current context for private actions. The browser holds a persistent HttpOnly SameSite=Lax cookie. SQLite stores a SHA-256 digest of its random secret. Rotation invalidates earlier credentials. Clearing a cookie cannot revoke an already copied credential. Anonymous access has no absolute cap and can be lost permanently after 365 inactive days. Registered access expires after 30 idle or 90 total days.

Use [local provisioning](../taskflow/README.md#run-locally) for the encrypted attempt key and pinned offline digest file. Link uses salted Argon2id. No candidate goes to a network service. Never log headers, credentials, the injected environment or private query data. Limit browser diagnostics to disposable work and keep authentication traces off.

## Upgrade and recovery

1. Stop all writers. Use the SQLite backup API, for example the CLI `.backup` command, to a new private file outside the checkout. Restore to a separate disposable file. Compare migration history, ordered projects and issues, integrity_check and foreign_key_check.
2. Rehearse setup on the copy. Migration 0004 preserves projects and issues and leaves them unassigned. Only start a protected build. Keep the original backup. Use the same verified absolute database selection throughout the actual upgrade.
3. Register the desired owner and independently confirm the stable user ID with that person. Email is unverified. Stop the server again. Follow the [operator commands](../specs/001-authentication-authorization/contracts/operator.md) to check and assign the entire set. Resolve reported project ID collisions offline before retrying. The command has no HTTP equivalent. Recheck for zero remaining projects and verify recipient-only access after restart.
4. If migration fails, stay offline and restore the verified backup with its matching migration history. If any new writes have occurred, first preserve the latest database and reconcile them on separate copies before deciding what to restore. Never serve the database using the old unprotected build.

## Database selection

From `taskflow/`, the default database is `./taskflow.db`. The optional
`TASKFLOW_DB` environment variable selects a local file path. Relative paths
resolve from the process working directory. The CLI and server share
[databaseUrl](../taskflow/src/server/db/database-url.ts). Use the same path for migrations
and runtime. An absolute path avoids ambiguity across working directories.

- Setup applies migrations to the selected file. Use a disposable database
  for experiments and reserve `smoke.db` for Playwright.
- Keep database files, sidecars, credentials and local environment files out
  of version control and public assets. Review [ignore rules](../taskflow/.gitignore)
  and Vite's file deny list if changing file names or extensions.
- Keep Prisma and filesystem access in server code. The browser receives
  the [session view](../specs/001-authentication-authorization/contracts/http.md#account-endpoints)
  and [project, issue and health fields](DOMAIN.md). Keep name keys internal.
- Project and issue writes require JSON. Their endpoints disable HTTP caching and
  return generic database errors without paths, queries or stack traces.

Issue URLs scope reads and writes to the named project. Missing projects and out-of-project
issues return 404. The API rejects unknown issue fields and requires the saved revision on updates.

## Failure handling

The health endpoint returns `Cache-Control: no-store` on success and failure.
Database exceptions map to a generic 503. Keep file paths, stack traces,
query details and project data out of the response. The
[server tests](../taskflow/src/server/health/health.handlers.test.ts) exercise the error path
with a private path in the exception.
