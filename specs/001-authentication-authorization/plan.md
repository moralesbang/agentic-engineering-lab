# Implementation Plan · TaskFlow authentication and authorization

**Checkout** `chore/spec-kit-getting-started` · **Spec Kit feature** `001-authentication-authorization` · 2026-12-15 · [Specification](spec.md)

## Summary

Establish a private anonymous workspace on first use. Link credentials to its stable user or authenticate an existing account without merging work. Follow [ADR 0002](../../docs/adr/0002-authentication.md) for opaque sessions, rotation, expiry, revocation and server authorization. Keep the existing SQLite database and use [Lucia’s session reference](https://lucia-auth.com/) for server-managed authentication. A membership represents sole ownership. No collaboration, roles, password reset or remote access.

## Technical context

| Area | Planned approach |
| --- | --- |
| Runtime | TypeScript 6, React 19, TanStack Start/Router, Query 5 and Form, Tailwind 4, Vite 8, Nitro, Bun 1.4.5 and Node 24 tooling |
| Authentication | Lucia session pattern, node-argon2, platform crypto, reviewed server session repository. See [research](research.md). |
| Persistence | Prisma 7 with @prisma/adapter-libsql, local SQLite selected by TASKFLOW_DB and separate disposable test files. |
| Verification | Vitest, Playwright Chromium, file-backed SQLite concurrency tests, production Bun smoke and WCAG 2.2 AA review |
| Scale and performance | Single loopback application, multiple profiles and tabs. Indexed session and membership checks, bounded password work, no hash or network calls under transaction locks. Measure hash cost and contention in the production build. AC-20 and AC-31 set a 5-second upper bound for masking a revoked session in other active tabs. |

## Constitution check

[Constitution 1.1.0](../../.specify/memory/constitution.md). Initial review permits design work. Post-design review leaves the following implementation gates in force. No exception or approval is implied.

| Principles | Before research | After design |
| --- | --- | --- |
| I, VIII | Preserve [ADR 0001](../../docs/adr/0001-architecture.md) and ADR 0002. | Same SQLite provider, migration history, server/db boundary and loopback deployment. No replacement ADR required. |
| II, III, X | Seven P1 stories, AC-01 through AC-33 define outcomes. | Coverage below. For each integrity, permission or state rule first demonstrate a failing test for the intended reason, implement minimally, refactor and retain regression coverage. |
| IV | All existing private routes require protection. | Session plus action and membership predicates on reads and final writes. Health alone is public among existing APIs. |
| V, VI | No plaintext storage. Evaluate established libraries. | [Research](research.md) documents library gaps and risks. Require security review before custom session code. Keep recoverable secrets encrypted at rest. |
| VII, IX | Automated evidence and human release approval required. | [Quickstart](quickstart.md) defines future CI and production smoke. Deployment requires a recorded human approver, environment and exact revision. |

## Project structure

- `specs/001-authentication-authorization/` contains this plan, [research](research.md), [model and migration](data-model.md), [HTTP contract](contracts/http.md), [operator contract](contracts/operator.md) and [quickstart](quickstart.md).
- `taskflow/prisma/`, `prisma.config.ts` and `src/server/db/` own migrations, CLI selection, lazy client and transaction infrastructure. Local scripts under `taskflow/scripts/` call server repositories.
- Under `taskflow/src/`, thin `routes/api/` modules inject authentication and feature repositories. `server/auth/` validates sessions and credentials, applies attempt policy and supplies verified caller context. `server/projects/` and `server/issues/` handlers parse and shape responses. Their repositories enforce access in scoped database operations. `server/health/` remains independent.
- `contracts/` owns public JSON types. `pages/WorkspacePage.tsx` and `pages/ProjectIssuesPage.tsx` compose account controls and workspace features. `features/auth/` owns account components, HTTP client and hooks. Project and issue hooks use the verified view supplied by page composition. `queryKeys.ts` scopes private keys to user and session generation. Keep health history independent. Only reusable UI and utilities belong in `shared/`.
- Colocate Vitest tests and keep browser journeys in `taskflow/e2e/`. Keep the existing CI workflow and dedicated Playwright SQLite file. Isolate attempt counters between scenarios.

## Integration order and boundaries

1. Resolve the review gates. Review Lucia session adaptations and verify library imports, hashing, cookie behavior and peer address handling under both development and built runtimes. Rehearse the [migration](data-model.md) offline. Never serve legacy data through unguarded routes.
2. Establish session and membership enforcement together. A protected handler accepts only an authenticated caller from the server boundary. Pass the transaction and caller as named inputs. Deny unspecified actions. Revalidate sessions with guarded SQLite writes in the operation transaction so rotation and writes serialize. Apply the [HTTP contract](contracts/http.md) to every existing project and issue method. Preserve stale revision checks, assignee labels and health polling.
3. Before UI implementation obtain Astra 6.3 approval for both widths, both account states, link, sign-in, switching, logout, warnings, validation, throttling, expiry and failures. Record approved glyph source and license. Follow [component checks](../../docs/ENGINEERING.md#component-checks), including named keyboard controls, decorative glyphs, busy skeletons, visible focus and associated errors. Allow paste and autofill. Explain permanent anonymous loss, inactivity, clearing data, return via sign-in and lack of password recovery.
4. On workspace entry use an origin lock, re-read session, bootstrap only as allowed and verify persistence. Block writes with actionable retry on unavailable storage, coordination or database. Offer cancel, link or explicit loss confirmation only for saved anonymous work. Preserve drafts on failed saves and same-user linking, requiring review before resubmission. Never carry drafts between owners.
5. For AC-20 and AC-31, mask private content and block workspace controls as soon as logout or an owner switch begins. Broadcast invalidation without private data. Active sibling tabs must apply the same protection on invalidation before the next interaction or display of private results. Independently of notification delivery, mask and block within 5 seconds of server revocation. Revalidate active sessions without renewing inactivity. Bound visibility from the start of the last successful check so a stalled request or late reply cannot extend the deadline. Also mask and block on account change, expiry timer, uncertain identity and pagehide, before suspension or history caching. Revalidate on pageshow including history restoration, focus and visibility return. Never expose previous private content during restoration. Keep the mask and controls locked through delayed or failed revalidation until the current identity is confirmed. Cancel private queries, discard old mutation callbacks and delayed results by generation, clear previous private caches and reset owner-specific views before display. Preserve cached results during ordinary same-context refresh. Keep credentials out of Query keys, mutation history, devtools, logs, traces, URLs and persistent script storage. Use ephemeral form submission inside an auth hook.
6. Before shipping update PRODUCT, DOMAIN, SECURITY, ARCHITECTURE, ENGINEERING, TESTING, setup instructions and the existing model diagram. Reconcile database selection, backups, test isolation and recovery. Retain local-only access and review anonymous expiry risk.

## Verification matrix

Every row needs automated evidence. Assert unchanged records and sessions on rejection except for admitted attempt accounting and independently committed logout.

| Criteria | Evidence |
| --- | --- |
| AC-01–06, AC-29 · SC-001, SC-008 | Persistent and isolated browser contexts, simultaneous tabs, user counts, failed cookie round trip, database outage and retry, existing issue workflow and health independence |
| AC-07–10, AC-21–22 · SC-004, SC-006 | Credential loss and saved URL denial, mobile and desktop keyboard journeys on both pages, warning content and glyph review |
| AC-11–14, AC-32 · SC-002 | Direct and form validation boundaries, full field snapshots, two connections racing one email and same-session variants with delayed replies |
| AC-15 · SC-002 | Inject failure before commit. Verify complete rollback, continued access through the original session and exactly one registration on retry. |
| AC-15a · SC-002 | Lose the response after registration commits and the browser persists the replacement cookie. Revalidate and restore the same registered user and workspace without replaying registration. |
| AC-15b · SC-002 | Lose the response after registration commits without persisting the replacement cookie. Verify the revoked credential grants no access. Keep private content masked and offer sign-in without automatic bootstrap or registration replay. In US4, verify real sign-in restores the original workspace. |
| AC-16–18, AC-27, AC-31 · SC-003, SC-004 | Independent sign-in, blocklist change, generic errors, cancel/link/confirm, pending saves, stale forms, delayed requests across owners |
| AC-19–20, AC-30–31 · SC-005 | Two browsers, delayed and lost notifications on logout and switch, logout under exhausted creation budget, history restore, exact idle and absolute cutoffs, background requests and expired writes |
| AC-23–24 · SC-007 | Controlled clock, simultaneous admissions, independent and combined scopes, retry rounding and non-extension |
| AC-25–26, AC-28 · SC-004 | Real API matrix per method and account type, same 404 body, invalid parent, ownership injection, concurrent normalized duplicates including long names, stale and forbidden updates |
| AC-33 · SC-008 | Fresh installation, in-place SQLite upgrade, operator preflight, both conflict classes, anonymous refusal, all-or-none assignment and recovery rehearsal |
| SEC-01–07 | Inspect hashes, rotation/replay, cookies, origin and CSRF failures, redaction, no-store and unauthenticated 401 across all targets |

## Complexity tracking

SQLite serializes writers. Keep transactions short and exercise contention with independent connections. Lucia provides a reference implementation. TaskFlow owns the adapted session lifecycle and requires security review under Principle VI before implementing it.
