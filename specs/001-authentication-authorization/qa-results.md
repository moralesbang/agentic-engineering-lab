# Authentication acceptance baseline

Run on 2026-12-16 against application revision `8eac928` with the local
[specification](spec.md), [verification matrix](verification.md) and new tests.
This is pre-implementation evidence. No success criterion is signed off.

## Reproduce

From `taskflow/`, run `bun run ci`. If Vitest stops the command, run
`bun run test:e2e` separately. Filter by ID with
`bun run test:e2e --grep AC-32`. Use `bun run test src/server/db/migration.test.ts`
for the upgrade and clean-install checks. Playwright uses loopback port 4173,
one worker and a fresh temporary SQLite file. Vitest applies migrations in memory.

## Results

Build, lint, format and type checks passed. The build warned about the existing
`generatedCode.constBindings` output option. CI stopped at Vitest with 56 passes
and two failures. Both AC-33 cases preserved the sampled rows and passed SQLite
integrity and foreign-key checks, then failed because `ProjectMembership` was absent.

Playwright ran separately with 9 passes and 57 failures. All eight existing
smoke cases and the new public health case passed. No tests were skipped.
The 57 failures break down as follows.

| Cases | Observed result |
| --- | --- |
| 10 · AC-26 | Without cookies and with an unrecognized cookie, project and issue lists returned 200, both creates returned 201 and issue PATCH returned 200. All should return 401. SQLite snapshots confirmed all six unauthorized writes persisted. |
| 2 · AC-05, AC-06, AC-33 | No user was created during concurrent first visits. A separate browser listed the project. A first visitor could also list an unassigned legacy project. |
| 2 · AC-09, AC-21, AC-22 | No keyboard linking control was found at 390 or 1280 pixels. The warning and icon assertions were unreachable. |
| 2 · AC-29 | No actionable alert appeared and the project input stayed enabled in both bootstrap failure simulations. The current app has no bootstrap flow. |
| 4 · AC-01, AC-11, AC-18, AC-19 | Session inspection, unauthenticated link and logout, and unknown sign-in returned 404. Expected 200 for inspection and 401 for the other three requests. |
| 37 · prerequisite failures | Bootstrap returned 404 instead of 201 in 4 access, 5 browser, 21 account and 7 limit cases. |

The bootstrap failures leave duplicate registration, authenticated isolation,
session rotation, logout replay, expiry and rate limiting unverified. They do
not demonstrate defects in those individual rules. All failures remain active.

## Traceability

Test titles carry FR and AC identifiers. The rows describe the assertions authored,
including assertions blocked by unmet prerequisites. See the [matrix](verification.md)
for the full criteria and security reviews.

| Executable suite | Requirements | Acceptance checks and scope |
| --- | --- | --- |
| [Anonymous and browser flows](../../taskflow/e2e/anonymous.spec.ts) | FR-01–06, FR-10–12, FR-15–17 | AC-01–10, AC-20–22, AC-29, AC-31, AC-33 cover health, reload, saved cookies, issue lifecycle, profile separation, loss, keyboard controls, pending logout, bootstrap failures and legacy visibility |
| [Resource access](../../taskflow/e2e/access.spec.ts) | FR-14, FR-17 | AC-25, AC-26, AC-28, AC-33 cover all five methods, raw lists, foreign and unassigned targets, mismatched parents, assignee labels, stale revisions, owner overrides, request precedence and normalized project races |
| [Account transitions](../../taskflow/e2e/authentication.spec.ts) | FR-07–10, FR-12, FR-14–16 | AC-11–15, AC-15a, AC-15b, AC-16–19, AC-26, AC-27, AC-31, AC-32 cover validation, duplicate credentials, races, rollback, cookie recovery, sign-in parity, replay, logout and consent |
| [Session and attempt limits](../../taskflow/e2e/limits.spec.ts) | FR-03, FR-05, FR-10, FR-13 | AC-02, AC-19, AC-23, AC-24, AC-30 cover all four budgets, competing creation requests, denied provisioning after logout and three expired-session cases |
| [Migration](../../taskflow/src/server/db/migration.test.ts) | FR-17 | AC-33 checks clean installation and populated upgrade with colliding names, null keys and an existing issue |
| [Existing smoke tests](../../taskflow/e2e/smoke.spec.ts) | FR-02 | AC-03 has existing browser coverage for the issue workflow. Its direct setup requests will need the page's session once access checks ship. |

## Remaining coverage

- AC-01–10 and AC-21–22 need a real persistent browser restart, checks before the first private read, anonymous issue-page controls, post-sign-in controls and approved icon, license and accessibility review. The browser checks assume English button names, a decorative SVG and alert-based errors pending design approval.
- AC-11–18 and AC-32 need form/API parity, paste and autofill, the reviewed blocklist and its update, duplicate sign-in guidance and controlled race ordering. Response-loss tests separate the two cookie outcomes at the API boundary. Browser recovery, masking and absence of automatic retries remain unverified.
- AC-19–20, AC-27 and AC-31 need history and suspended tabs, delayed reads and saves, draft handling, cancellation and concurrent consent changes. AC-29 still needs an outage during an existing session.
- AC-23–24 and AC-30 need an injectable clock for exact millisecond cutoffs, renewal, overlapping waits, restart and recovery at the first available instant. Expiry tests assume ISO UTC storage in the planned SQLite columns.
- AC-33 still needs the offline assignment command, conflict and rollback cases, recipient verification and restore rehearsal. Remaining security work includes HTTPS cookie flags, hash parameters, comprehensive redaction and production-server verification.
