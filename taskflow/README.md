# TaskFlow

TaskFlow is a single-user, local project tracker. Create projects, manage their issues, and check database connectivity. It has no sign-in, remote services or project editing. Keep the server on loopback while authentication is absent.

## Run locally

Use Bun 1.4 and Node.js 24 LTS for the CLI tools. From this directory, run

```sh
bun install
bun run setup
bun run dev
```

Open [TaskFlow](http://127.0.0.1:3000). Setup generates Prisma Client and applies pending migrations to `taskflow.db`. No credentials or environment file are needed. The optional `TASKFLOW_DB` variable selects a different local file. Use the same path for setup and the server.

## Projects

Enter a project name and an optional description on the Projects page, then select **Create project**. Names must be unique regardless of case and surrounding whitespace. Saved projects appear newest first and persist across reloads. For existing workspaces, run `bun run setup` to apply pending migrations before restarting the server.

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

Build before the first `bun run check` to generate the route tree. Playwright starts its own server at 127.0.0.1 on port 4173 and uses a separate `smoke.db`. Run `bun run start` to serve the production build locally.

## Linting and formatting

Run `bun run check` from this directory to run type-aware Oxlint, Oxfmt and TypeScript. Warnings fail the check. These commands also work individually.

| Check                  | Apply fixes        |
| ---------------------- | ------------------ |
| `bun run lint`         | `bun run lint:fix` |
| `bun run format:check` | `bun run format`   |

Oxlint checks React hooks, accessibility, promises, tests and TanStack Query and Router usage. Oxfmt sorts Tailwind classes using `src/styles.css`. Both tools respect the generated paths in `.gitignore`.

For live diagnostics and format on save, open this directory in your editor and enable the Oxc extension as the default formatter.
