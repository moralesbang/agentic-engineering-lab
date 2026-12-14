# TaskFlow architecture

TaskFlow is a modular monolith. One TanStack Start application serves React
pages and HTTP handlers. SQLite stores data in a local file. See
[ADR 0001](adr/0001-architecture.md) for the trade-offs.

## Where changes belong

| Concern | Entry point |
| --- | --- |
| Page URLs and HTTP handlers | [File-based routes](../taskflow/src/routes/) |
| Shared query cache and document shell | [Root route](../taskflow/src/routes/__root.tsx) |
| Views and presentation logic | [Components](../taskflow/src/components/) |
| Data hooks, query keys and HTTP clients | [Data layer](../taskflow/src/hooks/data/) |
| Other custom hooks | [Hooks](../taskflow/src/hooks/) |
| Wire types and reusable utilities | [Shared modules](../taskflow/src/shared/) |
| Response construction and database access | [Server modules](../taskflow/src/server/) |
| Stored data and schema changes | [Prisma schema and migrations](../taskflow/prisma/) |

## How projects are saved

[Projects](../taskflow/src/components/Projects.tsx) calls
[useProjects](../taskflow/src/hooks/data/useProjects.ts). The hook uses
[`queryKeys.projects.list()`](../taskflow/src/hooks/data/queryKeys.ts) to cache
the result under `["projects"]`. [GET /api/projects](../taskflow/src/routes/api/projects.ts)
returns an array ordered by descending creation time, then descending ID.
Each [project](../taskflow/src/shared/projects.ts) has an ID, name, nullable
description and ISO creation timestamp.

POST to the same route accepts JSON with a required name and optional description.
The [handlers](../taskflow/src/server/projects.ts) return 201 with the saved project,
400 for invalid input, 415 for a non-JSON media type, 409 for a duplicate name
or 503 for database failures. The form disables submission while saving.
On success, [useCreateProject](../taskflow/src/hooks/data/useCreateProject.ts)
calls the form's reset callback, cancels stale list requests, updates any cached
list with the saved project and invalidates the list to fetch the latest order.

## How a health check works

1. The workspace and health page call [useHealth](../taskflow/src/hooks/data/useHealth.ts).
   Both use `queryKeys.health.history()` to read `["health"]`, so navigation preserves recent checks.
2. [GET /api/health](../taskflow/src/routes/api/health.ts) passes the database
   probe to [healthResponse](../taskflow/src/server/health.ts). Tests can supply
   a probe that throws to exercise the failure path.
3. [checkDatabase](../taskflow/src/server/db.server.ts) reuses a Prisma client
   with the libSQL adapter. It requests only the first project ID. A successful
   read verifies the table exists even when there are no rows.
4. The [browser probe](../taskflow/src/hooks/data/health.api.ts) checks the HTTP status and JSON fields together, then appends a
   timed result to the cache. See [health states](DOMAIN.md) for the mapping.

## Build and runtime

[Vite](../taskflow/vite.config.ts) integrates TanStack Start, React, Tailwind CSS
and Nitro. TanStack Start handles development requests directly. For production,
Nitro targets Bun and uses the [renderer](../taskflow/nitro-renderer.mjs) to
load the TanStack SSR build directly. Verify this generated path after upgrading
Vite or Nitro. The production entry point is
`taskflow/.output/server/index.mjs`. Both the [Prisma CLI](../taskflow/prisma.config.ts)
and server use [databaseUrl](../taskflow/src/server/database-url.ts) to locate SQLite.
