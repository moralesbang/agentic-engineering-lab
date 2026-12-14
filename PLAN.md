# TaskFlow hybrid file organization

**Status — Implemented and verified.**
The starting point was commit `f251b86`. Check the working tree for newer changes
before moving files. Preserve unrelated work.

## Goal

Make a change easy to trace by feature while keeping HTTP contracts, browser
code and persistence separate. A developer investigating project creation
should be able to follow this path from `taskflow/src/`.

```text
routes/index.tsx → pages/WorkspacePage.tsx → features/projects/components/ProjectForm.tsx
  → features/projects/hooks/useCreateProject.ts → features/projects/projects.api.ts
  → POST /api/projects → routes/api/projects.ts
  → server/projects/projects.handlers.ts → server/projects/projects.repository.server.ts
```

Keep the existing [modular monolith](docs/adr/0001-architecture.md). Preserve
all URLs, HTTP payloads, database behavior, cache keys, visible UI and accessible
states. Leave schema, migrations, dependencies and generated files alone.
No new product features, generic service layer, barrel exports or path aliases.

## Start here

1. Read [AGENTS.md](AGENTS.md), [Architecture](docs/ARCHITECTURE.md),
   [Engineering](docs/ENGINEERING.md), [Domain](docs/DOMAIN.md),
   [Security](docs/SECURITY.md) and [Product](docs/PRODUCT.md). Check the
   actual code, tests and [Oxlint overrides](taskflow/.oxlintrc.json).
2. Run `git status --short` at the repository root. Run app commands from
   `taskflow/`. Follow the engineering guide for prerequisites on a fresh
   checkout. Record any existing failures with `bun run build`, `bun run check`
   and `bun run test`.
3. Work through the checkboxes in order. Update imports and named exports with
   each move. After each group run `bun run check` and `bun run test`.
   Keep this plan current if implementation spans multiple sessions.

## Placement rules

| Location under `src/` | Ownership and permitted dependencies |
| --- | --- |
| `routes/` | Keep TanStack file conventions, metadata and the root query provider. Page routes select pages. API routes inject repository functions into handlers. |
| `pages/` | Compose features and shared UI. Pages may call feature hooks. Keep requests and cache operations out of pages. |
| `features/<feature>/components/` | Own rendering, form state and handlers. Use the feature's hooks, presentation modules, shared code and contracts. |
| `features/<feature>/hooks/` | Own React integration, query policy, cache operations and UI-facing errors. Use the feature's HTTP client and the root query key factory. |
| `features/<feature>/*.api.ts` | Own browser requests, cancellation, HTTP status interpretation and response mapping. Keep React and TanStack Query out. |
| `features/<feature>/*.types.ts` and `*.constants.ts` | Keep feature-local models, hook options and nonvisual settings here. Keep component props and labels beside the components. |
| `contracts/` | Describe the JSON exchanged by browser and server. Keep browser timing, props, Prisma types and private fields out. |
| `shared/` | Reusable, feature-independent components and utilities. Promote code here only when multiple consumers need it across features or pages. |
| `server/<feature>/` | Handlers validate requests and construct responses. Repositories own database operations. Keep the existing injected function boundaries for tests. |
| `server/db/` | Own the Prisma client and SQLite URL selection. The Prisma CLI also imports the URL helper. |

Use direct imports. Features remain independent of one another. Compose them
in pages. Put any future feature-local custom hook in its feature's `hooks/`
directory. Create `shared/hooks/` only when a reusable hook exists. Keep one
PascalCase component per file, separate `.ts` modules for helpers and types,
and typed named parameters for new functions and hooks.

## Implementation checklist

All paths in the move tables are relative to `taskflow/src/`. Rows with the
same source describe a split. Keep the existing names of functions unless a
rename is specified.

### 1. Protect the new directories before moving files

- [x] Update the placement rules in [AGENTS.md](AGENTS.md) to reflect this
  approved layout, replacing the instructions for `src/components/` and
  `src/hooks/data/`. Retain the existing TypeScript, accessibility, testing
  and cache conventions. Point the query key link at `taskflow/src/queryKeys.ts`.
- [x] Extend `taskflow/.oxlintrc.json` while retaining the old globs during
  migration. Apply the existing server, generated code and Prisma import
  restrictions to `src/pages/**`, `src/features/**`, `src/shared/**`,
  `src/contracts/**` and `src/queryKeys.ts`. Keep API routes able to import
  server modules.
- [x] Apply the existing React and local component rules to production TSX in
  pages, feature components and shared components. Exclude `*.test.tsx` and
  the test-only render helper from component rules. Retain normal test linting.
- [x] Restrict direct `*.api` imports from pages and components. Prevent
  shared modules and contracts from depending on features or pages. Check
  overlapping overrides so a narrower rule cannot remove the server restrictions.
  Verify feature independence in review, including sibling-relative imports.

### 2. Separate contracts, shared code and query keys

| From | To |
| --- | --- |
| `shared/projects.ts` | `contracts/projects.contract.ts` |
| `shared/health.ts` | `contracts/health.contract.ts` |
| `shared/date.utils.ts` | `shared/utils/date.utils.ts` |
| `shared/range.utils.ts` | `shared/utils/range.utils.ts` |
| `components/Header.tsx` | `shared/components/Header.tsx` |
| `components/Skeleton.tsx` | `shared/components/Skeleton.tsx` |
| `hooks/data/queryKeys.ts` | `queryKeys.ts` |

- [x] Move these modules and update all consumers, including handlers and test
  fixtures. Keep `Project.createdAt` as an ISO string on the wire. Keep the
  stored `Date` and internal `nameKey` server-side.
- [x] Retain one `queryKeys` factory and the existing `projects.list()` and
  `health.history()` values. Use the same factory in tests and hooks.

### 3. Move projects and hide HTTP errors behind the hook

| From | To |
| --- | --- |
| `components/ProjectForm.tsx` | `features/projects/components/ProjectForm.tsx` |
| `components/Projects.tsx` | `features/projects/components/Projects.tsx` |
| `components/ProjectsSkeleton.tsx` | `features/projects/components/ProjectsSkeleton.tsx` |
| `components/EmptyProjects.tsx` | `features/projects/components/EmptyProjects.tsx` |
| `hooks/data/useProjects.ts` | `features/projects/hooks/useProjects.ts` |
| `hooks/data/useCreateProject.ts` | `features/projects/hooks/useCreateProject.ts` |
| `hooks/data/project.api.ts` | `features/projects/projects.api.ts` |
| `hooks/data/project.types.ts` | `features/projects/projects.types.ts` |

- [x] Move the files and update the workspace import. Preserve `ClientOnly`,
  loading and empty states, refresh behavior and request cancellation.
- [x] Keep `DuplicateNameError` in `projects.api.ts`. Derive `isDuplicateName`
  in `useCreateProject` using `mutation.error instanceof DuplicateNameError`.
  Return it with `mutate`, `reset`, `isPending` and `isError`. Remove the
  form's API import. Retain the typed `useCreateProject({ onCreate })` call.
- [x] Keep success ordering intact. Reset the form, cancel stale reads, update
  an existing cached list without duplicating the ID, then invalidate it.
  On failure preserve the draft. Editing the name clears duplicate feedback.
  Check both paths in `e2e/smoke.spec.ts`.

### 4. Move health and separate page tests

| From | To |
| --- | --- |
| `components/DatabaseStatus.tsx` | `features/health/components/DatabaseStatus.tsx` |
| `components/Summary.tsx` | `features/health/components/HealthSummary.tsx` |
| `components/History.tsx` | `features/health/components/HealthHistory.tsx` |
| `components/Services.tsx` | `features/health/components/HealthServices.tsx` |
| `components/health.types.ts` | `features/health/components/health.props.ts` |
| `components/health.constants.ts` | `features/health/components/health.labels.ts` |
| `hooks/data/useHealth.ts` | `features/health/hooks/useHealth.ts` |
| `hooks/data/health.api.ts` | `features/health/health.api.ts` |
| `hooks/data/health.api.test.ts` | `features/health/health.api.test.ts` |
| `hooks/data/health.constants.ts` | `features/health/health.constants.ts` |
| `hooks/data/health.types.ts` | `features/health/health.types.ts` |
| `components/Workspace.tsx` | `pages/WorkspacePage.tsx` |
| `components/HealthPage.tsx` | `pages/HealthPage.tsx` |
| `components/Workspace.test.tsx` | `pages/WorkspacePage.test.tsx` |
| `components/Workspace.test.tsx` | `pages/HealthPage.test.tsx` |
| `components/Workspace.test.tsx` | `pages/renderPage.test-utils.tsx` |

- [x] Rename component exports to match their filenames. Update `routes/index.tsx`
  and `routes/health.tsx`. Keep the router, root provider, styles and page
  metadata in their current locations.
- [x] Keep `Check`, timing and HTTP classification in the health feature.
  Preserve the 5-second timeout, 30-second polling, manual refresh, last 30
  results and shared history across navigation. The client measures each
  check. The hook appends it to the cache.
- [x] Move the workspace skeleton/link test into the workspace suite and the
  two health assertions into the health suite. Extract the shared router and
  QueryClient setup into `renderPage({ component, checks })`. Give each render
  a fresh client. Keep the existing Vitest discovery glob.

### 5. Split persistence from HTTP handlers

| From | To |
| --- | --- |
| `server/database-url.ts` | `server/db/database-url.ts` |
| `server/db.server.ts` | `server/db/client.server.ts` |
| `server/db.server.ts` | `server/projects/projects.repository.server.ts` |
| `server/db.server.ts` | `server/health/health.repository.server.ts` |
| `server/projects.ts` | `server/projects/projects.handlers.ts` |
| `server/projects.test.ts` | `server/projects/projects.handlers.test.ts` |
| `server/health.ts` | `server/health/health.handlers.ts` |
| `server/health.test.ts` | `server/health/health.handlers.test.ts` |

- [x] Export the lazy `database()` function from the client module. Preserve
  the global cached Prisma client, libSQL adapter and shared URL helper.
  Update **`taskflow/prisma.config.ts`** to import `./src/server/db/database-url`.
  Fix relative imports of the generated Prisma client in both new locations.
- [x] Move `projectFields`, `listProjects`, `nameKeyFor` and `createProject`
  together. Preserve descending creation time and ID ordering, trimmed
  NFC-normalized lowercase keys, checks for legacy null keys and conflict
  handling for Prisma `P2002`. Keep `checkDatabase` in the health repository
  reading the first project ID, including on an empty table.
- [x] Update `routes/api/projects.ts` and `routes/api/health.ts` to wire the
  moved functions together. Preserve injectable handlers, JSON validation,
  HTTP statuses, `no-store` headers and generic database errors.
- [x] Remove the superseded modules and obsolete lint globs once all imports
  have moved. Leave no compatibility re-exports.

### 6. Update navigation and verify

- [x] Update the ownership map and both flows in `docs/ARCHITECTURE.md`.
  Update `docs/ENGINEERING.md`, `docs/DOMAIN.md`, `docs/SECURITY.md`,
  `taskflow/README.md` and `AGENTS.md`. Check relative links against disk.
  ADR 0001 remains in force.
- [x] From the repository root, inspect the diff and search for obsolete
  paths. Exclude this migration map from the search.

```sh
git diff --check
git status --short
rg -n 'hooks/data|src/components/|shared/(projects|health|date\.utils|range\.utils)|server/(db\.server|database-url|projects\.ts|health\.ts)' AGENTS.md docs taskflow
```

- [x] Verify lint coverage with temporary failing examples in the new paths.
  Confirm a feature component importing a server module, a page importing
  an HTTP client and a shared component using `animate-spin` each fail.
  Remove only those temporary examples and rerun lint.
- [x] Run **`bun run ci` from `taskflow/`**. This builds, checks lint,
  formatting and types, runs Vitest, then exercises Playwright on port 4173
  with `smoke.db`. Confirm all existing browser journeys still pass, including
  duplicate recovery, failed refresh after a save and health recovery.
- [x] Smoke-test the production build with an isolated database. In a terminal
  under `taskflow/`, use a fresh temporary directory and an unused loopback
  port. The subshell keeps the database override local to the test.

```sh
(
  set -e
  scratch=$(mktemp -d)
  printf 'Temporary test directory: %s\n' "$scratch"
  export TASKFLOW_DB="$scratch/taskflow.db"
  bun run setup
  PORT=4174 NITRO_PORT=4174 bun run start
)
```

In a second terminal, verify the status codes and bodies on the same port.

```sh
base=http://127.0.0.1:4174/api
curl -i "$base/health"
curl -i -H 'Content-Type: application/json' -d '{"name":"Plan check"}' "$base/projects"
curl -i -H 'Content-Type: application/json' -d '{"name":" PLAN CHECK "}' "$base/projects"
curl -i "$base/projects"
```

Expect 200 with a connected database, 201 with the saved project, 409 for
the duplicate and 200 with exactly the saved project. Confirm `no-store`
and no internal fields. Stop the test server and clean up the temporary
database directory created above. Leave the user's workspace database alone.

## Completion criteria

The implementation is complete when the new paths and boundaries are in
place, the guides match the code, lint checks cover the moved modules, and
CI and the production smoke test pass. Report the checks run, any failures
or skipped checks, and any deviations from this plan. Keep unrelated edits
out of the migration.
