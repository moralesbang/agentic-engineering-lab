# TaskFlow architecture

TaskFlow is a modular monolith. One TanStack Start application serves React
pages and HTTP handlers. SQLite stores data in a local file. See
[ADR 0001](adr/0001-architecture.md) for the trade-offs.

[ADR 0002](adr/0002-authentication.md) records the decision to use server-side
sessions. The [data model](assets/authentication-data-model.md) shows sole ownership.

The [auth handlers](../taskflow/src/server/auth/) serve GET session and POST bootstrap, link, sign-in and logout under `/api/auth/`. See the [wire contract](../specs/001-authentication-authorization/contracts/http.md). The workspace gate verifies cookie persistence under Web Locks. Tabs broadcast invalidations, poll passively and mask stale views on suspension, expiry or uncertainty. Health has its own cache.

The server checks the credential before request policy, validates the input, compares context and scopes the operation by owner. A short SQLite write transaction rechecks the caller and commits foreground renewal with successful work. Admission events commit separately before hashing. Password work stays outside database locks. Retry contention only before application writes. Logout commits before any new anonymous bootstrap.

## Where changes belong

| Concern | Entry point |
| --- | --- |
| Page URLs and HTTP handlers | [File-based routes](../taskflow/src/routes/) |
| Shared query cache and document shell | [Root route](../taskflow/src/routes/__root.tsx) |
| Composition across features | [Pages](../taskflow/src/pages/) |
| Components, hooks, HTTP clients and local models | [Projects](../taskflow/src/features/projects/) and [health](../taskflow/src/features/health/) |
| Cache keys | [Query key factory](../taskflow/src/queryKeys.ts) |
| JSON exchanged by browser and server | [Contracts](../taskflow/src/contracts/) |
| Reusable views and utilities | [Shared components](../taskflow/src/shared/components/) and [utilities](../taskflow/src/shared/utils/) |
| Request validation, responses and repositories | [Project server code](../taskflow/src/server/projects/) and [health server code](../taskflow/src/server/health/) |
| Lazy Prisma client and SQLite URL | [Database modules](../taskflow/src/server/db/) |
| Stored data and schema changes | [Prisma schema and migrations](../taskflow/prisma/) |

## How projects are saved

1. The [index route](../taskflow/src/routes/index.tsx) selects
   [WorkspacePage](../taskflow/src/pages/WorkspacePage.tsx).
   [Projects](../taskflow/src/features/projects/components/Projects.tsx)
   renders the [form](../taskflow/src/features/projects/components/ProjectForm.tsx)
   on the client and reads the list with
   [useProjects](../taskflow/src/features/projects/hooks/useProjects.ts).
   The hook caches GET results under `queryKeys.projects.list({ userId, contextId })`.
2. The form passes a name and optional description to
   [useCreateProject](../taskflow/src/features/projects/hooks/useCreateProject.ts).
   The [HTTP client](../taskflow/src/features/projects/projects.api.ts)
   posts JSON to [/api/projects](../taskflow/src/routes/api/projects.ts).
3. The route injects [repository functions](../taskflow/src/server/projects/projects.repository.server.ts)
   into the [handlers](../taskflow/src/server/projects/projects.handlers.ts).
   The repository orders reads by descending creation time, then descending ID.
   It checks normalized names on creation and keeps name keys private.
   The [public project](../taskflow/src/contracts/projects.contract.ts)
   includes an ID, name, nullable description and ISO creation timestamp.
4. POST returns 201 on success. The form resets its TanStack Form fields in the
   hook's success callback. The hook cancels stale reads, prepends the saved
   project to any cached list without duplicating its ID, then invalidates the
   list to refresh the order.
5. Failures preserve the draft. For a duplicate (409), the client throws
   `DuplicateNameError` and the hook exposes `isDuplicateName`. Editing the
   name clears that feedback. Other errors include invalid input (400),
   unsupported media type (415) and database failures (503).

## How project issues are saved

Workspace project links open `/projects/{projectId}/issues`. The issues page uses
[feature hooks](../taskflow/src/features/issues/hooks/) to read and write the project's
list under `queryKeys.issues.list({ userId, contextId, projectId })`.

| Endpoint | Behavior |
| --- | --- |
| GET /api/projects/{projectId}/issues | Return the ordered list, including an empty array for an existing project |
| POST /api/projects/{projectId}/issues | Create an issue and return the saved row with 201 |
| PATCH /api/projects/{projectId}/issues/{issueId} | Change assignee or status at the supplied revision and return the saved row |

Routes inject the [issue repository](../taskflow/src/server/issues/issues.repository.server.ts)
into the handlers. Updates check the stored status and match membership, status, both IDs and the expected revision
in the write. A stale revision or unavailable transition yields 409. The client refreshes the
project list so the user can review the current issue before retrying. After a successful write,
the hook cancels older reads, reconciles the saved row by ID, and invalidates that project's list.
The [create form](../taskflow/src/features/issues/components/IssueForm.tsx) resets
its TanStack Form fields in the create mutation's success callback.

## How a health check works

1. The [workspace status](../taskflow/src/features/health/components/DatabaseStatus.tsx)
   and [HealthPage](../taskflow/src/pages/HealthPage.tsx) use
   [useHealth](../taskflow/src/features/health/hooks/useHealth.ts).
   Both read `queryKeys.health.history()` (`["health"]`), so navigation preserves recent checks.
2. [GET /api/health](../taskflow/src/routes/api/health.ts) passes the database
   probe to [healthResponse](../taskflow/src/server/health/health.handlers.ts).
   Tests can inject a failing probe.
3. [checkDatabase](../taskflow/src/server/health/health.repository.server.ts)
   uses the [cached Prisma client](../taskflow/src/server/db/client.server.ts)
   to read the first project ID. A successful read verifies the table exists
   even when there are no rows.
4. The [browser probe](../taskflow/src/features/health/health.api.ts) measures
   elapsed time and classifies the HTTP status and JSON together with a
   five-second timeout. The hook polls every 30 seconds, supports manual
   refresh and appends each result to the cache, keeping the latest 30.
   See [health states](DOMAIN.md) for the mapping.

## Build and runtime

[Vite](../taskflow/vite.config.ts) integrates TanStack Start, React, Tailwind CSS
and Nitro. TanStack Start handles development requests directly. For production,
Nitro targets Bun and uses the [renderer](../taskflow/nitro-renderer.mjs) to
load the TanStack SSR build directly. Verify this generated path after upgrading
Vite or Nitro. The production entry point is
`taskflow/.output/server/index.mjs`. Both the [Prisma CLI](../taskflow/prisma.config.ts)
and server use [databaseUrl](../taskflow/src/server/db/database-url.ts) to locate SQLite.
