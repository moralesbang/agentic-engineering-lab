# Authentication verification history

See [local verification](#local-verification) for the latest results.

## Acceptance baseline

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

## Coverage gaps at baseline

- AC-01–10 and AC-21–22 need a real persistent browser restart, checks before the first private read, anonymous issue-page controls, post-sign-in controls and approved icon, license and accessibility review. The browser checks assume English button names, a decorative SVG and alert-based errors pending design approval.
- AC-11–18 and AC-32 need form/API parity, paste and autofill, the reviewed blocklist and its update, duplicate sign-in guidance and controlled race ordering. Response-loss tests separate the two cookie outcomes at the API boundary. Browser recovery, masking and absence of automatic retries remain unverified.
- AC-19–20, AC-27 and AC-31 need history and suspended tabs, delayed reads and saves, draft handling, cancellation and concurrent consent changes. AC-29 still needs an outage during an existing session.
- AC-23–24 and AC-30 need an injectable clock for exact millisecond cutoffs, renewal, overlapping waits, restart and recovery at the first available instant. Expiry tests assume ISO UTC storage in the planned SQLite columns.
- AC-33 still needs the offline assignment command, conflict and rollback cases, recipient verification and restore rehearsal. Remaining security work includes HTTPS cookie flags, hash parameters, comprehensive redaction and production-server verification.

## Implementation setup · 2026-12-16

T001 at 062b193 used Bun 1.4.5, Node 24.11.1, frozen install, Chromium headless shell 1259 and free loopback port 4173. With an absolute temporary TASKFLOW_DB, Prisma needed an empty file created before setup. All three migrations then applied. CI passed build and static checks and reproduced the two AC-33 failures above (56 passes). Separate Playwright reproduced 9 passes and 57 failures.

T005 added three passing fixture tests. Type checking passed and Vitest reached 59 passes with the same two failures. TypeScript already included scripts. T006 and T007 ran the isolation and smoke suites twice in separate Playwright invocations, each with nine passes. The marker cookie was visible to page requests and absent in a new profile. Verify real attempt rows again after the schema lands.

## Foundation

T008–T015 reproduced 24 red assertions against the old schema and test-only unbuilt boundaries. Empty issuance lacked HttpOnly, unrestricted requests accepted bad headers and context, passive lifetimes stayed valid at equality, all four last-slot races admitted both requests and unbounded errors lacked 503. The no-replay case already passed. HTTP checks found missing HTML cache directives, exposed legacy data and a Vite preflight grant for another local port. Seven HTTP limit and expiry scenarios stopped at missing bootstrap, so they do not count as evidence of limit enforcement. Retest at the account phases.

T016 pinned cookie 2.0.2 and argon2 0.45.3. A temporary probe verified two concurrent hashes and verifications at 19 MiB, two passes and one lane (33 ms Node/Vite, 32 ms Bun/Nitro in one sample), cookie round trip and 127.0.0.1 despite forwarded headers. Bun needed the native package externalized and the server requestIP adapter. Probe removed and build regenerated.

T017–T022 passed Prisma validation and both fresh and upgrade cases. SQLite backup and restore on a populated three-migration file preserved its complete dump. The upgraded copy had four completed migrations, identical retained projects and issues, clean foreign keys and integrity. No server used that file.

T023–T031 passed 30 foundation tests and seven HTTP privacy cases. All ten missing or unrecognized cookie checks also passed. Four authenticated access tests still required bootstrap. The former project repository references the removed nameKey until T039. Keep the build offline.

## Resource protection

T032–T044. Project handler accepted an injected owner. All six seeded HTTP scenarios failed on unscoped reads or origin checks. After scoping, the test seed used Z where libSQL compares +00:00. Matching the adapter fixed the fixture. All 13 privacy and seeded HTTP checks and 90 Vitest cases passed. Rollback after membership failure left one project and membership from the preceding race. Existing handler and transition cases remain active.

## Anonymous entry

T045–T050. Five focused checks reproduced missing session and bootstrap endpoints and an enabled form without Web Locks. Project and issue keys compared equal across generations. Lost-cookie and browser restart scenarios require real identity issuance.

T051–T063 passed 36 focused Playwright tests including a real Chromium restart, isolated profiles, all smoke tests, concurrent tabs, cookie loss, denied coordination and retry after outages. 92 Vitest cases and static checks passed.

## Linking

The first focused run had 19 failures including missing link controls and 404 on direct registration. Four repository race tests then verified rollback and one winner. Fourteen direct checks passed covering validation, credential digests, rotation and isolation. The warning needed explicit sign-in wording. After correction, 31 focused checks passed including simulated loss with and without cookie persistence. Sign-in recovery is exercised separately in US4.

## Sign-in and switching

T080–T094. Eleven failures reproduced missing login and owner-switch safeguards. After implementation, 21 direct checks and 21 browser checks passed. Direct switch without notification removed the previous workspace in the measured 2.6-second test. Simulated history suspension, lost-link recovery and explicit saved-work consent passed. Static checks passed.

## Attempt limits and logout

All three retry notices initially failed. Five unit checks and nine independent HTTP and browser checks passed after adding waits and preventing duplicate automatic bootstrap. The combined creation and logout case depended on the next endpoint. The first logout checks found six failures, including missing 204, missing expiry choice and missing logout actions. After implementation, 55 cases passed and one found the tab clearing its own limit notice. Retaining the deadline fixed it. All 12 limit, retry and logout cases then passed. History, keyboard controls and the two-width checks passed in the broader run.

## Offline adoption

Vitest discovered the script test at T117. The no-op adapter left zero of two expected memberships. The protected build showed zero of one expected project after restart. With the real command the CLI and repository checks passed, including rollback after the second insert and two concurrent assignments. Bun initially echoed the operator ID. Disabling script echo removed it from captured output. Both clean and populated server restart cases passed on isolated files. The earlier SQLite backup rehearsal covers restoration.

## Local verification

On 2026-12-17 the local TaskFlow changes on top of `062b193` were tested with Bun 1.4.5 and Node 24.11.1. The TaskFlow source snapshot has SHA-256 `518f8cc957351e3e6404dc159b7043baac8f2dac1c1d31d36cf6a2accc928df3`. Reproduce from taskflow/ with the following command.

```sh
git ls-files -co --exclude-standard -z | LC_ALL=C sort -z | xargs -0 shasum -a 256 | shasum -a 256
```

Final `bun run ci` passed the build, type-aware lint, formatting, TypeScript, 101 Vitest tests and 123 Playwright tests with zero failures or skips. The existing build warning about `generatedCode.constBindings` remains. Vite printed connection reset diagnostics during browser request cancellation.

A clean copy installed from the frozen app lockfile and applied migrations 0001–0004 to a disposable absolute path. The operator test ran in the verbose full Vitest suite. TypeScript listed the assignment script and its test. The browser harness supplies disposable inputs. No personal Keychain entry or live workspace was used.

The [adoption tests](../../taskflow/e2e/adoption.spec.ts) now change the index and its pin together before restarting the built server. Both fresh and upgraded instances reject the newly blocked password on link and accept it for the original account on sign-in. The [stalled validation tests](../../taskflow/e2e/stale-identity.spec.ts) hold a real pre-transition session response while the server processes logout or switching. Pausing before the initial list rendered prevented both tests reaching the transition. Pausing after the saved project appears lets the test advance five seconds, verify hidden content and disabled editing, then release the old reply and check the new account state.

The [two-tab link test](../../taskflow/e2e/link-race.spec.ts) held the first request until both forms were pending. The original implementation changed both controls to the registered state without reporting completion. Both tabs now announce completion for the same verified workspace after a single POST. The [late-save case](../../taskflow/e2e/stale-identity.spec.ts) delayed a committed project response until after switching and editing a new draft. The new owner saw only their own project and retained the draft.

### Keyboard review

The [approved design](design.md) specifies the dialog heading as the initial focus target and Cancel for a potential loss of work. All four [account keyboard cases](../../taskflow/e2e/account-control.spec.ts) initially failed on heading focus. After rendering the mode before opening the dialog, both Projects and Project issues passed at 390 and 1280 px. Enter opens the dialog, Tab reaches email on link, the switch warning focuses Cancel and Escape returns focus to the opener. The registered control exposes an accessible name, a decorative SVG and no horizontal overflow. The installed CircleUserRound is from lucide-react 1.91.0 under the ISC license, copyright 2026 Lucide Icons and Contributors.

[Link UI](../../taskflow/e2e/link-ui.spec.ts) checks invalid-field descriptions and first-error focus. [Anonymous journeys](../../taskflow/e2e/anonymous.spec.ts) cover the loss, inactivity, return and reset warnings. Both pages use busy skeletons while checking access. The account styles define an indigo focus outline and 44 px actions. These checks do not establish full WCAG 2.2 AA conformance. Screen-reader output, actual password-manager autofill and clipboard paste remain unverified.

### Security audit

- SEC-01 and SEC-02. [Account HTTP cases](../../taskflow/e2e/authentication.spec.ts) check distinct hashes, preserved records and replay. The separate built-server probe observed Argon2id v19 with 19,456 KiB, two passes and parallelism one. One local link took 25 ms including HTTP and database work. [Expiry cases](../../taskflow/e2e/limits.spec.ts) reject expired writes.
- SEC-03 and SEC-04. The built server on 127.0.0.1 used the actual loopback peer for the attempt digest despite a different forwarded address. A foreign port returned 403. Chromium's request context received a host-only HttpOnly SameSite=Lax cookie on loopback HTTP. The [cookie tests](../../taskflow/src/server/auth/session.test.ts) verify Secure on HTTPS by serialization. No TLS deployment was exercised.
- SEC-05 and SEC-06. [Privacy tests](../../taskflow/e2e/privacy.spec.ts) check HTML, URLs, script storage, session persistence, errors, health and no-store responses. The probe found no submitted credentials, session cookie value, password hash or attempt key in captured server output, including during lock contention. A scan of .output/public found no attempt-key or database environment names, hash fields, Prisma imports or Argon2id markers. Playwright traces, video and screenshots were off. [History checks](../../taskflow/e2e/logout-history.spec.ts) cover failed restoration.
- SEC-07. [Resource policy](../../taskflow/e2e/resource-policy.spec.ts) exercises both account states. The separate probe observed 401 before bootstrap, project 201, duplicate 409 and the expected list. Assign, clear, start, complete and reopen persisted five successive revisions. A competing SQLite writer forced 503. After releasing the lock the original project remained the only one.

Keep T130 open for the partial rows in [verification](verification.md). Manual accessibility and credential-entry checks remain outstanding. No production target, exact deployment revision or human deployment approval was recorded.
