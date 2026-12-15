# TaskFlow issue creation, assignment and status transitions

**Status — Implemented.** From the workspace, a person can open a project, create an issue, assign it, and move it through its lifecycle. Reloading the project shows the saved values.

## Workflow

TaskFlow has no user directory. For this first release, an assignee is an optional display name entered locally. A person can assign at creation, reassign later, or clear the assignment. Assignment grants no permissions. Trim names, preserve casing, and store an empty assignment as null. See the [current domain](../DOMAIN.md) and [local access model](../SECURITY.md).

Each issue belongs to one existing project. Require a trimmed, nonblank title and allow an optional description. Trim descriptions and store blanks as null. Allow repeated titles. New issues start in To do. Assignment and status can change independently, including on an unassigned issue.

| Current status | Available transitions |
| --- | --- |
| To do (`todo`) | Start work → In progress |
| In progress (`in_progress`) | Complete → Done, or return to To do |
| Done (`done`) | Reopen → In progress |

## Implementation order

- [x] **Persist issues.** Extend the [Prisma schema](../../taskflow/prisma/schema.prisma) with an Issue model containing a generated ID, project foreign key, title, nullable description and assignee, status defaulting to `todo`, creation time, and an integer revision starting at zero. Add the inverse project relation and an index supporting project lists ordered by creation time then ID, both descending. Include an additive SQLite migration with a status check and foreign key constraint. Apply it to a disposable database containing existing projects and verify each opens with an empty issue list. Generate Prisma Client through app setup.
- [x] **Define the HTTP contract.** Add issue request and response types under `src/contracts/`. Serialize creation time as an ISO string and include the saved revision. Implement the following project-scoped endpoints with thin routes injecting a repository into `src/server/issues/` handlers. Follow the [project handler](../../taskflow/src/server/projects/projects.handlers.ts) for JSON validation, no-store headers and generic database failures.

  | Endpoint | Successful response |
  | --- | --- |
  | GET /api/projects/{projectId}/issues | 200 with the ordered issue list, including an empty list for an existing project |
  | POST /api/projects/{projectId}/issues | Accept title, optional description and optional assignee. Return 201 with the saved issue. |
  | PATCH /api/projects/{projectId}/issues/{issueId} | Accept a revision and exactly one change, either assignee (string or null) or target status. Return 200 with the updated issue. |

- [x] **Enforce updates on the server.** Scope reads and writes by project. Return 404 for missing projects and issues outside the requested project. Reject malformed bodies, unsupported fields and unknown status values with 400, and unsupported write media types with 415. Validate the transition table against the stored status. Return 409 for an unavailable transition or a stale revision. Update only the requested field and atomically increment the revision conditional on the expected revision. Two tabs editing the same revision must produce at most one successful update. Return 503 for unexpected database failures.
- [x] **Connect the project view.** Link each workspace project to a project issues page at `/projects/{projectId}/issues`. Compose the page in `src/pages/`. Put the HTTP client, components and hooks under `src/features/issues/`. Add a project-specific issue list key to the [query key factory](../../taskflow/src/queryKeys.ts). On success, reconcile the returned issue by ID and invalidate only that project's list. Prevent an older in-flight read from overwriting a successful mutation.
- [x] **Finish the interaction.** Provide labeled creation fields, an assignee editor with a clear action, and controls for the available transitions. Reset the form after a successful create. Disable pending actions, preserve drafts on failure, and show a retry action for failed reads. On conflict, refresh the issue and let the person review its current values before retrying. Show a busy region with decorative skeleton rows on first load, keep cached rows visible during refresh, and distinguish an empty project from a missing project.
- [x] **Document shipped behavior.** Update the product journey, domain fields and transition table, architecture routes and cache keys, and security guide's description of local read/write access once the implementation passes verification.

## Acceptance checks

1. Use colocated Vitest tests for normalization, field validation, every pair of current and requested statuses, response codes and sanitized errors. Exercise repository writes against migrated SQLite, including reassignment, clearing, a cross-project update and two writes sharing a revision.
2. Test the page and hooks with delayed reads, failed saves and a stale revision. Check accessible names, draft retention, refresh behavior and cache isolation when switching projects. Follow the [component checks](../ENGINEERING.md#component-checks).
3. Extend the [Playwright journey](../../taskflow/e2e/smoke.spec.ts). Create two projects, create an unassigned issue in one, assign and reassign it, start and complete it, then reopen and clear its assignment. Reload to verify the saved status and empty assignee. Open the other project and verify its issue list is empty.
4. Run `bun run ci` from `taskflow/`. Against a disposable migrated database, start the production build and exercise create, assign, transition and list over HTTP. Verify persistence after restart and record any checks that could not run.

## Verification

`bun run ci` passed, including 56 Vitest tests and eight Playwright tests.
A production HTTP check opened an existing project after migration, created and assigned an
issue, started work, and confirmed that a stale write returned 409. Restarting the production
server against the same SQLite file returned the saved issue with its assignment, status and revision.
