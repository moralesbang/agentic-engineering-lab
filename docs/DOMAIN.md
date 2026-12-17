# TaskFlow domain

## Workspace and projects

A **workspace** is the set of project memberships for one User. Linking sets emailKey, passwordHash and registeredAt together without changing the user ID. Each project has at most one ProjectMembership. Each project owns its issues in the
[Prisma schema](../taskflow/prisma/schema.prisma).

| Field | Meaning |
| --- | --- |
| `id` | String primary key with a generated CUID default |
| `name` | Required, trimmed, nonblank display name with original casing |
| `description` | Optional text, trimmed and stored as null when blank |
| `nameKey` | Internal key on membership, unique per user, derived by trimming, NFC normalization and lowercasing |
| `createdAt` | Required timestamp defaulting to creation time |

The [project contract](../taskflow/src/contracts/projects.contract.ts) exposes
`createdAt` as an ISO string and omits `nameKey`.

The login identifier is an unverified email address of up to 254 characters.
Trim and lowercase it for comparison. Dots and plus tags remain significant.
Passwords preserve spaces and must contain 15–128 Unicode code points.
The offline blocklist applies when linking. An update leaves existing sign-ins usable.

Migration 0004 drops Project.nameKey. Unassigned legacy rows remain hidden. Offline assignment recomputes every key and rejects all assignments if any names collide. A composite unique index protects concurrent inserts.

An empty project table is healthy. A successful check proves the table can be
read. It says nothing about write access or whether any projects exist.

## Issues

Each issue has a generated string ID, a required project ID, and a nonblank trimmed title.
Repeated titles are allowed. Description and assignee are optional, trimmed strings. Blanks
are stored as null and casing is preserved. The assignee is a locally entered display name.
The creation timestamp is exposed as an ISO string. Lists sort by creation time and then ID,
both descending.

| Current status | Allowed next status |
| --- | --- |
| To do (`todo`, initial) | In progress |
| In progress (`in_progress`) | Done or To do |
| Done (`done`) | In progress |

Revision starts at zero. Each successful assignment or transition increments it once.
Either change can be made independently. Unassigned issues follow the same lifecycle.

## Health checks

Each check represents one browser request to `GET /api/health`. The
[response type](../taskflow/src/contracts/health.contract.ts) describes the fields.
The [browser probe](../taskflow/src/features/health/health.api.ts) interprets them together.

| HTTP result | JSON `status` | JSON `database` | Browser state | Meaning |
| --- | --- | --- | --- | --- |
| 200 | `ok` | `connected` | `healthy` | API responded and SQLite read succeeded |
| 503 | `unavailable` | `unavailable` | `database` | API responded and the database check failed |
| Unexpected status or body | — | — | `invalid` | Response did not match the contract. Database state unknown. |
| Fetch failure or timeout | — | — | `unreachable` | No usable response. Database state unknown. |

Before the first result, the workspace and health page show skeletons.
Refresh keeps the previous result visible. The workspace summarizes
`healthy` as **Connected** and all failures as **Unavailable**.

Checks run every 30 seconds while the tab is active and on manual refresh.
The request timeout is five seconds. Each result records completion time and
elapsed milliseconds measured in the browser, including network time. The
query cache retains the latest 30 results. Reloading clears the history.
