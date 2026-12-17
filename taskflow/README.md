# TaskFlow

TaskFlow keeps projects and issues private to a local browser workspace. Link an email and password to return from another browser on the same instance. Email is unverified. There is no password reset.

## Run locally

Use Bun 1.4.5 and Node 24. Stop any existing instance and read [upgrade and recovery](../docs/SECURITY.md#upgrade-and-recovery) before migrating. Use one absolute TASKFLOW_DB for setup, the launcher and all operator commands. The example below creates a new installation outside the checkout on macOS. Keep the exports for future sessions.

```sh
umask 077
mkdir -p "$HOME/.taskflow"
export TASKFLOW_DB="$HOME/.taskflow/taskflow.db"
export TASKFLOW_BLOCKLIST="$HOME/.taskflow/blocked-v1.sha256"
touch "$TASKFLOW_DB"
bun install --frozen-lockfile
bun run setup
```

For initial provisioning, download the pinned public data archive into a private temporary directory. The builder verifies its integrity before reading any data and refuses to overwrite an existing index. Remove the temporary archive after successful conversion. The init command stores a random key in the OS secret store. Use it once per new database. Never replace a missing key without following [the recovery procedure](../specs/001-authentication-authorization/provisioning.md).

```sh
stage="$(mktemp -d)"
curl -fsSL https://registry.npmjs.org/@zxcvbn-ts/language-common/-/language-common-4.2.0.tgz -o "$stage/source.tgz"
bun scripts/local-inputs.ts index "$stage/source.tgz" "$TASKFLOW_BLOCKLIST"
bun scripts/local-inputs.ts init
bun scripts/local-inputs.ts dev
```

Open [TaskFlow](http://127.0.0.1:3000) in a dedicated browser profile. For a built server run `bun run build` and `bun scripts/local-inputs.ts start`. The direct dev and start scripts require a trusted launcher to inject the [server inputs](../specs/001-authentication-authorization/provisioning.md). Stay on loopback.

## Projects

Enter a project name and an optional description on the Projects page, then select **Create project**. Names must be unique within your workspace regardless of case and surrounding whitespace. Saved projects appear newest first and persist across reloads. For existing workspaces, run `bun run setup` to apply pending migrations before restarting the server.

Select a project name to open its issues. Create an issue, set or clear its assignee, and use the status controls to start, complete, or reopen it.

## Application health

Select the status in the workspace header or open [Application health](http://127.0.0.1:3000/health). TaskFlow checks the API and SQLite every 30 seconds while the tab is active. **Check now** runs an immediate check. The history shows up to 30 real results and resets on reload.

A database failure can still leave the API responding. If the API cannot be reached or returns an unexpected response, SQLite status is unknown. Check duration measures the entire request from the browser.

## Architecture

The modular monolith runs the React UI and HTTP routes in one TanStack Start app. Bun manages dependencies and runs the production server. Vite builds the app with Tailwind CSS and Nitro.

- `src/routes` contains the page and HTTP entry points. TanStack Router generates the route tree on dev or build.
- [Pages](src/pages/) compose [features](src/features/) and [shared UI](src/shared/components/). Each feature owns its components, hooks and HTTP client.
- [Contracts](src/contracts/) describe public JSON. Feature hooks use the [query key factory](src/queryKeys.ts) to share cached data across pages.
- API routes inject repository functions into feature handlers. The [architecture guide](../docs/ARCHITECTURE.md) traces project creation and health checks.
- `src/server` owns database access through Prisma and the libSQL adapter for local SQLite. The initial migration creates an empty Project table.
- `GET /api/health` checks that the Project table can be read. It returns HTTP 200 on success or 503 if unavailable.

## Verify

For CI, run `bun install --frozen-lockfile`, `bunx playwright install --with-deps chromium --only-shell` and `bun run ci`. The build generates Prisma Client and the route tree before linting and type checking.

After setup, run

```sh
bun run test
bun run build
bun run check
bunx playwright install chromium
bun run test:e2e
```

Build before the first `bun run check` to generate the route tree. Playwright starts its own server at 127.0.0.1 on port 4173 and uses a temporary `smoke.db`. Adoption tests need the current build and port 4198.

## Linting and formatting

Run `bun run check` from this directory to run type-aware Oxlint, Oxfmt and TypeScript. Warnings fail the check. These commands also work individually.

| Check                  | Apply fixes        |
| ---------------------- | ------------------ |
| `bun run lint`         | `bun run lint:fix` |
| `bun run format:check` | `bun run format`   |

Oxlint checks React hooks, accessibility, promises, tests and TanStack Query and Router usage. Oxfmt sorts Tailwind classes using `src/styles.css`. Both tools respect the generated paths in `.gitignore`.

For live diagnostics and format on save, open this directory in your editor and enable the Oxc extension as the default formatter.
