# ADR 0002 — Authenticate TaskFlow users with server-side sessions

**Status** — Accepted on 2026-12-15. Implemented for local use. See the [verification matrix](../../specs/001-authentication-authorization/verification.md) for remaining review work.

## Context

The [authentication requirements](../specs/003-authentication.md) let visitors
start with a private anonymous workspace. Linking credentials must preserve the
user and all saved work. Signing in to another account must switch workspaces
without merging them. Logout must revoke access across tabs in the current
browser while leaving independently signed-in browsers active.

TaskFlow serves its browser and HTTP API from one application. This decision
keeps [ADR 0001](0001-architecture.md) in force, including local SQLite storage
and the [loopback-only boundary](../SECURITY.md).

## Decision

Use opaque, database-backed sessions for both anonymous and registered users.
The browser holds a persistent, host-only, HttpOnly, SameSite cookie with a
random credential. Require Secure over HTTPS. Store only a digest of the
credential in SQLite. Keep the user, expiry and revocation state on the server.
Check the trusted origin and enforce CSRF protection on state changes,
including sign-in, linking and logout.

The [data model](../assets/authentication-data-model.md) shows how
sessions identify users and how ownership limits access to projects and issues.

### Session lifecycle

- Establish anonymous access through an explicit workspace bootstrap operation.
  Coordinate simultaneous first visits before accepting writes. Health checks
  never create users or renew sessions.
- Validate the session on every protected request. Enforce inactivity and
  absolute limits on the server. Only successful, user-initiated workspace
  requests renew activity. A database failure must preserve the browser's
  existing credential and block access until validation succeeds.
- Link credentials to the existing user exactly once. On sign-in, switch to the
  registered user only after authentication succeeds. In either transition,
  replace the current session atomically with the account change. A losing
  concurrent request must leave the winning cookie intact.
- Revoke the current registered session on logout independently of whether a
  fresh anonymous workspace can be created. After registered expiry, wait for
  the user to choose sign-in or a new anonymous workspace.

### Project authorization

Derive the caller from the validated session. Keep routes thin and pass the
verified identity to server handlers. Deny actions by default. Repositories
must scope reads and writes to the owner, including the parent project and
issue IDs for issue updates. Reject ownership overrides. Preserve the revision
check in the final write. An assignee is a display label only.

Direct project and issue requests without a valid session return 401 and never
create an account. For authenticated callers, return the same 404 status and
body for missing, unassigned, foreign or mismatched resources. Report revision
and transition conflicts only after verifying access.

Scope private query data to the active identity and disable HTTP caching.
On account changes, synchronize tabs, discard late results and clear the
previous owner's data. Bind writes to the session context in which the form
was opened so a stale tab cannot submit work under a replacement cookie.

## Alternatives and trade-offs

Self-contained JWTs or encrypted cookie sessions can avoid a database lookup.
Immediate revocation and activity-based expiry would still require server state
for TaskFlow. A single session record makes those rules easier to enforce.
The cost is a lookup per protected request, writes for qualifying activity and
dependence on database availability. Monitor SQLite write contention.

An authentication framework can provide server-side sessions. The local implementation uses the [reviewed session design](../../specs/001-authentication-authorization/security-review.md). Verify in-place linking, concurrent rotation, credential storage
and expiry behavior against the requirements before adoption. Follow the
[constitution](../../.specify/memory/constitution.md) for established security
libraries and review of any custom session management. Exact timeout and
attempt budgets remain product decisions.

## When to revisit

Reassess session storage if multiple hosts must share state or SQLite write
contention affects use. Reconsider token-based access if independent services
or external API clients need to verify credentials. Collaboration would require
a separate decision about project membership.
