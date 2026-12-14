# TaskFlow security boundaries

## Local access

TaskFlow has no sign-in or authorization checks. Anyone who can reach the
server can read and create projects. Keep the [development server](../taskflow/vite.config.ts)
and [production start command](../taskflow/package.json) bound to `127.0.0.1`.
Avoid public tunnels and port forwarding. Revisit authentication, authorization
and data ownership before introducing shared access.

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
- Keep Prisma and filesystem access in server code. The browser needs only
  the public [project and health fields](DOMAIN.md). Keep name keys internal.
- Project writes require JSON. Both project endpoints disable HTTP caching and
  return generic database errors without paths, queries or stack traces.

## Failure handling

The health endpoint returns `Cache-Control: no-store` on success and failure.
Database exceptions map to a generic 503. Keep file paths, stack traces,
query details and project data out of the response. The
[server tests](../taskflow/src/server/health/health.handlers.test.ts) exercise the error path
with a private path in the exception.
