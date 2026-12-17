# Traceability matrix · TaskFlow authentication and authorization

**Local verification · 2026-12-17.** See the [tested snapshot and results](qa-results.md#local-verification). Pass indicates supporting automated tests or documented review. Partial identifies additional checks needed before sign-off.

Use the [specification](spec.md#functional-requirements) for requirements and the [plan](plan.md#verification-matrix) for the verification strategy. Follow each FR to its AC rows below. Task IDs refer to [tasks.md](tasks.md), which identifies the test files and execution order. Use [disposable instances](quickstart.md) throughout.

## Functional requirements

| Requirement | [Business rules](spec.md#business-rules-and-scope) | [Acceptance checks](#acceptance-checks) |
| --- | --- | --- |
| FR-01 · First anonymous identity | D-02, D-03 | AC-01, AC-02, AC-06, AC-29 |
| FR-02 · Work without registration | D-03 | AC-03 |
| FR-03 · Session continuity and expiry choice | D-02, D-03, D-12 | AC-04, AC-30 |
| FR-04 · Shared session across tabs and windows | D-02, D-05, D-07 | AC-05, AC-06, AC-20, AC-31 |
| FR-05 · Permanent anonymous access loss | D-04, D-12 | AC-07, AC-08, AC-30 |
| FR-06 · Anonymous linking control | D-03, D-05 | AC-09, AC-10 |
| FR-07 · Email and password linking | D-06, D-08, D-12 | AC-11, AC-12, AC-13, AC-32 |
| FR-08 · Atomic registration preserving work | D-06, D-08, D-10 | AC-14, AC-15, AC-15a, AC-15b, AC-31, AC-32 |
| FR-09 · Return to a registered workspace | D-01, D-08, D-12 | AC-16, AC-17, AC-18 |
| FR-10 · Logout of the current session | D-05, D-12 | AC-19, AC-20 |
| FR-11 · Licensed account icon | Design approval | AC-21 |
| FR-12 · Access loss and recovery warnings | D-04, D-07, D-09 | AC-22, AC-27 |
| FR-13 · Attempt limits | D-12 | AC-23, AC-24 |
| FR-14 · Session, ownership and project membership | D-10 | AC-25, AC-26, AC-28 |
| FR-15 · Safe workspace switching | D-07, D-10 | AC-27, AC-31 |
| FR-16 · Storage and persistence failures | D-02, D-04 | AC-15, AC-15a, AC-15b, AC-29 |
| FR-17 · Operator assignment of existing records | D-10, D-11 | AC-33 |

## Acceptance checks

Apply the [HTTP contract](contracts/http.md) and [model limits](data-model.md). On rejection, compare accounts, sessions and workspace records before and after. Allow only admitted attempt accounting and independently committed logout. For browser transitions inspect both the displayed state and persisted data.

| Scenario | Verification and expected result | Test tasks | Result / evidence |
| --- | --- | --- | --- |
| AC-01 | Health page and API create zero users. First workspace access establishes one anonymous session before private reads. | T045, T046 | [Pass](qa-results.md#anonymous-entry) |
| AC-02 | Reload with a valid cookie. ID and user count stay constant even with creation capacity exhausted. | T045, T095 | [Pass](qa-results.md#anonymous-entry) |
| AC-03 | Create a project and issue, assign, clear, start, complete and reopen. Reload preserves state without a registration prompt blocking work. | T046 | [Pass](qa-results.md#anonymous-entry) |
| AC-04 | Restart a persistent browser profile. The same projects and issues return in order. | T046 | [Pass](qa-results.md#anonymous-entry) |
| AC-05 | Refresh another tab and window. Both see the same work. An isolated profile sees none. | T007, T047 | [Pass](qa-results.md#anonymous-entry) |
| AC-06 | Open two tabs simultaneously. Verify one identity before enabling writes and mutual visibility after refresh. | T047 | [Pass](qa-results.md#anonymous-entry) |
| AC-07 | Clear the only credential. A fresh ID sees no work, old rows remain and a separately retained valid copy still works in a control run. | T063 | [Pass](qa-results.md#anonymous-entry) |
| AC-08 | Try saved URLs and supplied user or project IDs after loss. No access or reclamation succeeds. | T063 | [Pass](qa-results.md#anonymous-entry) |
| AC-09 | On workspace and issue pages at both widths, focus and activate the named linking control by keyboard. Anonymous users see no logout. | T064 | [Pass](qa-results.md#keyboard-review) |
| AC-10 | After linking and after sign-in, both pages expose logout and hide linking at both widths. | T105 | [Pass](qa-results.md#keyboard-review) |
| AC-11 | Link with email and password alone. The current user becomes registered immediately without verification. | T066 | [Pass](qa-results.md#linking) |
| AC-12 | Compare form and API for empty, malformed and 254/255-character emails, dots and plus tags. Check 14/15/128/129 code points, spaces, emoji, paste, autofill and blocked passwords. Only compliant values pass. Errors identify the field. | T064, T065, T069 | [Partial · manual paste and autofill](qa-results.md#keyboard-review) |
| AC-13 | Vary case and surrounding spaces on a taken email. Refuse linking, offer sign-in, disclose no details and preserve both accounts. | T066 | [Pass](qa-results.md#linking) |
| AC-14 | Compare user count, IDs and all project and issue fields including revisions and timestamps across linking. No differences. | T066 | [Pass](qa-results.md#linking) |
| AC-15 | Interrupt persistence before commit. Verify full rollback, usable original session and exactly one registration after retry. | T013, T067 | [Pass](qa-results.md#linking) |
| AC-15a | Lose the reply after commit with the new cookie stored. Revalidation restores the same registered workspace without replay. | T068 | [Pass](qa-results.md#linking) |
| AC-15b | Lose the reply before storing the new cookie after commit. Deny the old credential, mask data, explain uncertainty and offer sign-in. No replay or bootstrap. Explicit sign-in restores the same ID and work without adding users. | T068, T080 | [Pass](qa-results.md#linking) |
| AC-16 | Sign in from another browser on the same instance. Refresh the first to see changes. Repeat after adding the password to the blocklist. | T080 | [Pass](qa-results.md#local-verification) |
| AC-17 | Clear all session evidence and reopen the workspace. Expect fresh anonymous access per AC-01. Sign in and recover the original ID and all saved work. | T080 | [Pass](qa-results.md#sign-in-and-switching) |
| AC-18 | Compare unknown email, wrong password and changed edge spaces. Same generic status and body, same active workspace. | T080, T082 | [Pass](qa-results.md#sign-in-and-switching) |
| AC-19 | Log out of one browser. Deny replay, retain the other browser and open a fresh workspace when allowed. Under 429 stay signed out, show wait and exercise sign-in and later retry separately. | T102, T103 | [Pass](qa-results.md#attempt-limits-and-logout) |
| AC-20 | Mask and disable immediately on logout and on sibling invalidation. Check the shared 5-second deadline below. Restore history and suspended tabs with stalled or failed validation. No private results or interaction until validated, even with late replies. | T103 | [Pass](qa-results.md#local-verification) |
| AC-21 | Compare both account states with the approved glyph, source and license. Verify a decorative glyph and independent accessible name. | T004, T105, T126 | [Pass](qa-results.md#keyboard-review) |
| AC-22 | Check inline non-blocking guidance on clearing data, inactivity, permanent loss and return after linking. Disclose unavailable password reset before submission. | T064, T126 | [Pass](qa-results.md#keyboard-review) |
| AC-23 | Exhaust each budget separately. First excess returns 429 with integer Retry-After seconds and no replacement cookie. Limited provisioning cannot undo logout. | T011, T095, T096, T102 | [Pass](qa-results.md#attempt-limits-and-logout) |
| AC-24 | Share IP across profiles, vary independent scopes and race the last slot. Rejections never extend the wait. Retry succeeds when all applicable windows permit it. | T011, T095, T096 | [Pass](qa-results.md#attempt-limits-and-logout) |
| AC-25 | Compare raw project and issue lists for separate anonymous and registered owners. An assignee matching another email grants no access. | T032, T033, T044, T079 | [Pass](qa-results.md#resource-protection) |
| AC-26 | Exercise every resource method against owned, foreign, unassigned, missing and mismatched IDs, including two owned projects. Apply the precedence below. Reject owner overrides and compare unchanged rows. | T032, T033, T034, T036 | [Pass](qa-results.md#resource-protection) |
| AC-27 | With saved work test cancel, link, confirm and failed sign-in. Only successful sign-in ends anonymous access, without merge or deletion. Drafts or pending saves alone cause no warning. Recheck concurrent saves. | T081, T082 | [Pass](qa-results.md#sign-in-and-switching) |
| AC-28 | Reuse a name across owners successfully. Trim, NFC and case variants conflict within one workspace, even concurrently. | T032, T035 | [Pass](qa-results.md#resource-protection) |
| AC-29 | Block cookies or interrupt persistence. Show actionable errors and disable saves. Restore and retry for one usable identity. Preserve an existing valid session through outages. | T045, T047, T048, T049 | [Pass](qa-results.md#anonymous-entry) |
| AC-30 | Check each deadline below. Expired writes change nothing. Anonymous expiry follows AC-07. Keep the expired registered credential recognizable. Expect masked work and a choice of sign-in or fresh access without automatic creation. Contrast with AC-17. | T010, T063, T104 | [Pass](qa-results.md#attempt-limits-and-logout) |
| AC-31 | Delay reads and saves across tabs. After linking retain drafts for review only for the verified same owner. On switch apply AC-20 including the 5-second deadline, discard old drafts and replies, reject stale forms and never replay writes. | T068, T083, T103 | [Pass](qa-results.md#local-verification) |
| AC-32 | Race two users for one normalized email. One wins and the other retains anonymous access under AC-13. Race shared tabs with identical input, different passwords and different emails. Only one rotation succeeds. The loser reports completion and refreshes without overwriting credentials. | T067, T068 | [Pass](qa-results.md#local-verification) |
| AC-33 | Rehearse [offline assignment](contracts/operator.md). Visitors cannot claim legacy work. Anonymous recipients, conflicts within the batch or with the recipient, and mid-batch failures change nothing. Report conflicts before writes. Verify recipient-only access, preserved relationships and metadata, empty rerun and clean install. | T008, T022, T114, T115, T116 | [Pass](qa-results.md#offline-adoption) |

**AC-26 precedence.** Missing, invalid, revoked or expired sessions always yield 401. With a valid session apply request checks (403, 415, 400 as applicable). For otherwise valid requests, stale or missing required context yields identical 409 `context_changed` bodies across targets. With valid context, inaccessible and mismatched targets match the missing target's 404 body. Only in-scope operations may report a business conflict (409).

**AC-20 and AC-31 deadline.** For logout and owner switch, keep another tab active and measure from server revocation with a controlled clock. Deliver the notification early, after 5 seconds or never. Require masking and disabled controls immediately on receipt and by 5,000 ms in all cases, even if validation stalls. A delayed response for the old session cannot restore content. Background validation must leave inactivity unchanged.

**AC-30 deadlines.** Test 1 ms before and exactly at 365 days of anonymous inactivity, 30 days of registered inactivity and 90 days since linking or sign-in. Only the earlier instant succeeds. Isolate each boundary. Successful user-initiated workspace requests renew inactivity. Failures, polling and health checks do not. Renewal never moves the absolute deadline.

**AC-23 and AC-24 budgets.** Test anonymous creation at 20/hour per IP, linking at 5/15 minutes per anonymous user, sign-in at 10/15 minutes per normalized email including unknown addresses and combined linking/sign-in at 60/15 minutes per IP. Keep other budgets available for isolated checks. For overlapping limits verify the longest applicable wait rounded up to seconds.

## Security checks

Run T129 for every row on success and failure. Retain only sanitized findings.

| Control | Required observation | Supporting tasks | Result / evidence |
| --- | --- | --- | --- |
| SEC-01 | Equal passwords produce distinct salted adaptive hashes. Inspect storage for plaintext or reversible copies and verify hash cost. | T066, T072, T128 | [Pass](qa-results.md#security-audit) |
| SEC-02 | Linking and sign-in rotate credentials. Replay after either transition, expiry or logout grants no access. | T009, T066, T080, T103, T104 | [Pass](qa-results.md#security-audit) |
| SEC-03 | Verify host-only, HttpOnly, SameSite and Secure over HTTPS. HTTP stays on loopback. No token in URLs or script storage. | T009, T069, T128 | [Pass](qa-results.md#security-audit) |
| SEC-04 | Reject unprotected cross-origin mutations including link, sign-in and logout. Verify unchanged identity and records. | T012, T034, T066, T080, T102 | [Pass](qa-results.md#security-audit) |
| SEC-05 | Inspect logs, traces, URLs, errors, health, HTML and API responses. Exclude secrets, hashes, unrelated IDs, paths and stacks. Only owners receive their email. | T014, T034, T050, T069, T084, T106 | [Pass](qa-results.md#security-audit) |
| SEC-06 | Verify private successes, errors and redirects carry Cache-Control no-store. Exercise AC-20 and AC-31 with history and delayed requests. | T014, T083, T103 | [Pass](qa-results.md#security-audit) |
| SEC-07 | Apply AC-26 to every protected method. Verify session-derived ownership and zero disclosure, mutation or automatic creation on 401. | T012, T032, T033, T034, T044 | [Pass](qa-results.md#security-audit) |

## Success criteria

| Outcome | Required scenarios | Verification milestone | Result / evidence |
| --- | --- | --- | --- |
| SC-001 · One identity, zero registration interruptions | AC-01–AC-06 | T062 | [Pass](qa-results.md#local-verification) |
| SC-002 · Preserved data, one registration per race, recovery without replay | AC-11–AC-15, AC-15a, AC-15b, AC-32 | T079, T094 | [Partial · AC-12](qa-results.md#local-verification) |
| SC-003 · Full recovery, zero unintended switches | AC-16–AC-18, AC-27 | T094 | [Pass](qa-results.md#local-verification) |
| SC-004 · Zero unauthorized reads or writes across both account states | AC-08, AC-25, AC-26, AC-28, AC-31 | T044, T079, T094 | [Pass](qa-results.md#local-verification) |
| SC-005 · Mask by 5 seconds on logout or switch, enforce all three expiry limits | AC-19, AC-20, AC-30, AC-31 | T083, T103, T113 | [Pass](qa-results.md#local-verification) |
| SC-006 · Keyboard access, correct controls and complete warnings | AC-09, AC-10, AC-21, AC-22 | T079, T113, T126 | [Partial · screen reader](qa-results.md#local-verification) |
| SC-007 · All four budgets enforce limits and recover | AC-23, AC-24 | T101 | [Pass](qa-results.md#local-verification) |
| SC-008 · One usable identity on retry and zero unauthorized legacy changes | AC-29, AC-33 | T062, T121 | [Pass](qa-results.md#local-verification) |

## Delivery checks

| [Constraint](spec.md#security-and-release-constraints) | Required evidence | Tasks | Result / evidence |
| --- | --- | --- | --- |
| 1 · Design | Record Astra 6.3 approval before UI implementation for both widths, pages, account states, transitions, warnings, limits and failures. Include glyph attribution. | T004 | [Pass](qa-results.md#keyboard-review) |
| 2 · Accessibility | Record WCAG 2.2 AA review across account flows including keyboard, visible focus, names and field-associated errors. | T064, T105, T126 | [Partial · screen reader](qa-results.md#keyboard-review) |
| 3 · Engineering | Review [component checks](../../docs/ENGINEERING.md#component-checks), server ownership and session tests, and browser transitions. Run `bun run ci` from `taskflow/` with zero failures or skips and exercise the built loopback server. | T031, T044, T094, T113, T126, T127, T128 | [Pass](qa-results.md#local-verification) |
| 4 · Documentation | Compare product, domain, architecture and security guides with shipped behavior. Check setup and test instructions on a clean install. | T122, T123, T124, T125 | [Pass](qa-results.md#local-verification) |

Track the session security review and provisioning records in T002 and T003. Before closing T130, review outstanding approvals separately from the [product limits approved on 2026-12-16](spec.md#assumptions). Record human approval, target and exact revision before any production deployment.
