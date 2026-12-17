---
description: "Implementation tasks for TaskFlow authentication and authorization"
---

# Tasks · TaskFlow authentication and authorization

Use [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), the [HTTP](contracts/http.md) and [operator](contracts/operator.md) contracts, and [quickstart.md](quickstart.md). All seven stories are P1. Numbers retain the specification's identity. Order follows dependencies.

## Execution rules

- Paths start at the repository root. Run app commands in `taskflow/` with disposable databases only. Use `bun run test <path>` for Vitest and `bun run test:e2e <path>` for Playwright, removing the leading `taskflow/`.
- Each **Red** checkpoint blocks its corresponding production changes. Write automated acceptance tests first, run them, and record the failing assertion and intended reason in the review evidence. Missing imports, broken fixtures and unrelated failures do not count. Use real HTTP or database observations, test doubles at unbuilt boundaries and seeded identities as needed. Retain already passing regressions. Repeat red → minimal fix → green → refactor for each additional rule or defect.
- Check both success and denial. Compare stored rows, activity, credentials and cookies on rejection, allowing only admitted attempt accounting and separately committed logout. Keep evidence sanitized. Verify each implementation task with its focused assertions before integration. Rerun the whole phase at **Green**.
- Follow [component checks](../../docs/ENGINEERING.md#component-checks) and [repository conventions](../../AGENTS.md). Use typed named inputs, direct imports, separate props and labels, feature hooks and stable accessible selectors. Keep generated files out of commits.
- `[P]` marks independent work within the batches below. Unmarked tasks run in order within their phase. Parallel test writing does not imply concurrent use of the same database or port.

## Phase 1 · Setup

Prepare isolated evidence and review inputs without changing application behavior.

- [X] T001 Verify Bun 1.4.5, Node 24, locked install, Chromium and free port 4173 per `specs/001-authentication-authorization/quickstart.md`. Record baseline CI results with a temporary absolute TASKFLOW_DB.
- [X] T002 [P] Pin the Lucia reference and license in `specs/001-authentication-authorization/research.md`. Obtain and record Principle VI security review of the listed adaptations, failure modes and anonymous expiry risk before custom session work.
- [X] T003 [P] Document the reviewed offline digest list, license, version, checksum, update procedure and encrypted attempt-key provider in `specs/001-authentication-authorization/provisioning.md`. Include disposable equivalents without real secrets.
- [X] T004 [P] Obtain and record Astra 6.3 approval in `specs/001-authentication-authorization/design.md` for both widths, pages, states and every flow in plan step 3, including the glyph source and license. This gates UI implementation only.
- [X] T005 [P] Build `taskflow/src/server/db/fixtures.test-utils.ts` for isolated migration histories, seeded accounts, two connections, controllable clocks, barriers, fault injection and ordered snapshots. Verify cleanup on failure. Add `scripts/**/*.test.ts` alongside `src/**/*.test.{ts,tsx}` in `taskflow/vitest.config.ts` and append `scripts` to the existing includes in `taskflow/tsconfig.json`. Rerun `bun run test` and `bun run typecheck` against the T001 baseline.
- [X] T006 [P] Configure `taskflow/playwright.config.ts` to isolate attempt windows on dedicated smoke.db without changing limits, disable sensitive recordings and verify repeated runs cannot contaminate each other.
- [X] T007 Provide `taskflow/e2e/auth.fixture.ts` with page-context requests, isolated profiles, in-memory credentials and disposable test provisioning from T003. Verify cookie sharing only within a profile.

## Phase 2 · Foundation

Block story implementation until shared storage, session checks and attempt admission pass. Keep the application offline except for isolated tests until all private methods are guarded. T004 may proceed alongside server work.

### Acceptance tests first

- [X] T008 [P] Test fresh and 0003 upgrades in `taskflow/src/server/db/migration.test.ts` (AC-33). Compare legacy null keys, duplicate names, related issues and retained fields. Check empty ownership, schema constraints, foreign keys and integrity.
- [X] T009 [P] Test session issuance, ambiguous cookies, invalid digests, replay, revoked generations, late renewal and cookie attributes in `taskflow/src/server/auth/session.test.ts` (SEC-02, SEC-03).
- [X] T010 [P] Test AC-30 in `taskflow/src/server/auth/activity.test.ts` one millisecond before and at each cutoff. Cover foreground success, background traffic, failures, absolute cap and expiry while waiting for a write.
- [X] T011 [P] Test all four AC-23 and AC-24 windows in `taskflow/src/server/auth/attempts.test.ts` with separate connections, shared and independent scopes, restart, last-slot races, longest rounded wait, non-extension and recovery.
- [X] T012 [P] Test Host, Origin, fetch metadata, required headers, JSON, context precedence and peer detection ignoring forwarded values in `taskflow/src/server/auth/request.test.ts` (SEC-04, SEC-07).
- [X] T013 [P] Test bounded contention, rollback, fresh reads and ambiguous commit handling in `taskflow/src/server/db/transaction.test.ts`. Require 503 on exhaustion and no uncertain replay.
- [X] T014 [P] Test private HTML, redirects, API errors and success for no-store, empty private SSR and sanitized output in `taskflow/e2e/privacy.spec.ts` (SEC-05, SEC-06). Extend for each new route before wiring it.
- [X] T015 **Red** Write and run the HTTP budget assertions from T095 and expiry assertions from T104 here before implementing their shared rules. Run T008–T014 per `specs/001-authentication-authorization/plan.md` and confirm each new shared rule has a behavioral failure before implementing it.

### Shared implementation

- [X] T016 Pin maintained cookie tooling and node-argon2 in `taskflow/package.json` and `taskflow/bun.lock`. Probe imports, cookie round trips, actual loopback peer and bounded hash cost in isolated Node/Vite and Bun/Nitro builds before adoption.
- [X] T017 Model identity in `taskflow/prisma/schema.prisma` per data-model.md `User.id`, `User.createdAt`, `User.emailKey`, `User.passwordHash`, `User.registeredAt`. Check anonymous and registered combinations against T008.
- [X] T018 Add sessions in `taskflow/prisma/schema.prisma` per data-model.md `Session.id`, `Session.userId`, `Session.credentialDigest`, `Session.contextId`, `Session.createdAt`, `Session.lastActivityAt`, `Session.absoluteExpiresAt`, `Session.revokedAt`, `Session.endReason`. Validate relations and indexes.
- [X] T019 Add admission events in `taskflow/prisma/schema.prisma` per data-model.md `Attempt.id`, `Attempt.budget`, `Attempt.scopeDigest`, `Attempt.occurredAt`. Validate the window lookup index.
- [X] T020 Move name uniqueness to ownership in `taskflow/prisma/schema.prisma` per data-model.md `ProjectMembership.projectId`, `ProjectMembership.userId`, `ProjectMembership.nameKey`, `Project.nameKey` (remove), `Project.id`, `Project.name`, `Project.description`, `Project.createdAt`.
- [X] T021 Append `taskflow/prisma/migrations/0004_authentication/migration.sql` for T017–T020 with SQL checks and indexes. Preserve data-model.md `Issue.id`, `Issue.projectId`, `Issue.title`, `Issue.description`, `Issue.assignee`, `Issue.status`, `Issue.createdAt`, `Issue.revision` and ordering index. Regenerate Prisma and pass T008.
- [X] T022 Rehearse the offline migration and SQLite backup API restore on a disposable legacy copy per `specs/001-authentication-authorization/data-model.md`. Verify snapshots and migration state without starting an unprotected server.
- [X] T023 [P] Implement short write transactions with bounded whole-operation retry only on certain rollback in `taskflow/src/server/db/transaction.server.ts`. Pass T013.
- [X] T024 [P] Implement request and foreground classification in `taskflow/src/server/auth/request.server.ts` per T012, denying cross-origin grants and using the runtime peer.
- [X] T025 [P] Implement instance- and generation-scoped persistent cookies, rotation cleanup and the non-authenticating logout hint in `taskflow/src/server/auth/cookies.server.ts`. Check T009.
- [X] T026 [P] Define public active and signed-out views, request bodies and safe error codes in `taskflow/src/contracts/auth.contract.ts`. Type-check against `specs/001-authentication-authorization/contracts/http.md`.
- [X] T027 [P] Apply no-store and sanitized error handling across private responses in `taskflow/src/start.ts` and keep private data out of `taskflow/src/routes/__root.tsx` SSR. Verify T014 on existing routes.
- [X] T028 Implement reviewed random issuance, digest-only persistence, constant-time validation and active generation resolution in `taskflow/src/server/auth/session.repository.server.ts`. Pass T009.
- [X] T029 Implement guarded session and context rechecks, deadline calculation and transactional foreground renewal in `taskflow/src/server/auth/activity.server.ts`. Pass T010 without renewing rejected actions.
- [X] T030 Implement keyed scope derivation from T003 and atomic prune/count/admit in `taskflow/src/server/auth/attempts.repository.server.ts`. Commit before costly work, fail closed on missing key and pass T011.
- [X] T031 **Green** Rerun T008–T014 with `taskflow/prisma/schema.prisma` generated on disposable files. Verify expired sessions and exhausted budgets leave protected rows unchanged.

## Phase 3 · US2 · Keep projects private (P1)

**Independent test** Seed two users of each type and unassigned work. Compare all five resource methods with owned, foreign, mismatched and missing targets without relying on the registration UI.

- [X] T032 [P] [US2] Extend strict input and envelope tests in `taskflow/src/server/projects/projects.handlers.test.ts`. Test GET/POST projects in `taskflow/e2e/projects-access.spec.ts` for AC-25 and AC-28. Check scoped raw lists, order, override rejection and same-name creation across owners.
- [X] T033 [P] [US2] Extend validation and transition tests in `taskflow/src/server/issues/issues.handlers.test.ts`. Test nested GET/POST and PATCH in `taskflow/e2e/issues-access.spec.ts` for AC-26. Compare exact 404 bodies across invalid parents, foreign, unassigned and mismatched IDs even on stale or forbidden edits. Include assignee email and owner injection.
- [X] T034 [P] [US2] Test every resource method in `taskflow/e2e/resource-policy.spec.ts` for session-first 401 across targets, 403, 415, 400, context 409 and generic 503. Assert no implicit creation, leaks or renewal (SEC-04–07). Combine failures per `specs/001-authentication-authorization/contracts/http.md`. Require 401 before request validation, then 403, 415 and 400 as applicable before context checks. For otherwise valid requests with stale context or missing required context, require identical 409 `context_changed` bodies across owned, foreign, unassigned, missing and mismatched targets before ownership 404 or business conflicts. Compare data and activity before and after each denial.
- [X] T035 [P] [US2] Race normalized long, case, whitespace and NFC duplicates and inject membership failure in `taskflow/src/server/projects/projects.repository.test.ts`. Require one owner row per success and no orphan.
- [X] T036 [P] [US2] Replace the hard-coded migration list with T005 in `taskflow/src/server/issues/issues.repository.test.ts`. Race same-revision edits, rotation and expiry against updates. Assert scoped 409, single increment and unchanged denials.
- [X] T037 [US2] **Red** Run T032–T036 against the existing routes under `taskflow/src/routes/api/projects.ts` and nested routes. Confirm unauthorized access or missing safeguards are observed.
- [X] T038 [US2] Build the deny-by-default action boundary in `taskflow/src/server/auth/authorize.server.ts`. Resolve session first, validate request and context, then pass verified caller and transaction to the scoped operation.
- [X] T039 [P] [US2] Scope ordered project reads and atomically create project plus membership in `taskflow/src/server/projects/projects.repository.server.ts`. Replace the legacy scan with a reusable normalization function in `taskflow/src/server/projects/name-key.ts`. Map only the composite collision to duplicate.
- [X] T040 [P] [US2] Scope issue lists and creation through an authorized parent in `taskflow/src/server/issues/issues.repository.server.ts`. Verify owned empty lists and denied creation.
- [X] T041 [US2] Guard final updates by membership, both IDs, stored status and revision in `taskflow/src/server/issues/issues.repository.server.ts`. Recheck scope on zero matches before reporting conflict. Pass T036.
- [X] T042 [P] [US2] Wire T038–T039 through `taskflow/src/server/projects/projects.handlers.ts` and `taskflow/src/routes/api/projects.ts`. Pass T032 including strict fields and preserved envelopes.
- [X] T043 [P] [US2] Wire T038, T040 and T041 through `taskflow/src/server/issues/issues.handlers.ts`, `taskflow/src/routes/api/projects.$projectId.issues.ts` and `taskflow/src/routes/api/projects.$projectId.issues.$issueId.ts`. Pass T033 including input and transition coverage.
- [X] T044 [US2] **Green** Run T032–T036 and both handler suites against `specs/001-authentication-authorization/contracts/http.md`. Verify the server portion of SC-004 (AC-25, AC-26, AC-28, SEC-07) for both seeded states before enabling workspace access.

## Phase 4 · US1 · Start working without registration (P1)

**Independent test** Open two fresh tabs simultaneously, finish the issue lifecycle, restart the profile and compare a separate profile. Block persistence and retry. Health alone must create no user.

- [X] T045 [P] [US1] Test session GET and bootstrap POST in `taskflow/e2e/bootstrap.spec.ts` for every signed-out reason, explicit choice, active reuse, status, cookie round trip, failed writes and free reuse under a full budget (AC-01, AC-02, AC-29).
- [X] T046 [P] [US1] Extend `taskflow/e2e/smoke.spec.ts` with authenticated setup through page requests, health-only user counts, persistent restart and the full create, assign, clear, start, complete and reopen journey (AC-03, AC-04). Preserve conflict recovery.
- [X] T047 [P] [US1] Test simultaneous first visits, shared windows, isolation, blocked cookies, missing locks, outage and retry in `taskflow/e2e/anonymous.spec.ts` (AC-05, AC-06, AC-29). Check counts and disabled saves before verification.
- [X] T048 [P] [US1] Test scoped keys, manual versus automatic refresh, busy skeletons, cached content and failed draft retention in `taskflow/src/pages/WorkspacePage.test.tsx`. Include unchanged health history.
- [X] T049 [P] [US1] Extend `taskflow/src/features/issues/hooks/useSaveIssue.test.tsx` for scoped conflict recovery. Test issue-page direct entry, stale context versus revision and failed draft retention in `taskflow/src/pages/ProjectIssuesPage.test.tsx`.
- [X] T050 [US1] **Red** Write and run T063 before implementing lost-cookie handling here. Run T045–T049 and extend `taskflow/e2e/privacy.spec.ts` to session and bootstrap. Confirm missing identity, coordination and persistence protections.
- [X] T051 [US1] Implement non-renewing session views and choice rules in `taskflow/src/server/auth/session.handlers.ts`. Derive saved work from committed memberships and expose only the current owner's fields.
- [X] T052 [US1] Implement active reuse or admitted atomic anonymous creation in `taskflow/src/server/auth/bootstrap.repository.server.ts`. Issue cookies only after commit and preserve existing credentials on failure.
- [X] T053 [US1] Inject T051–T052 in `taskflow/src/routes/api/auth.session.ts` and `taskflow/src/routes/api/auth.bootstrap.ts`. Verify T045 and public health independence in `taskflow/src/server/health/health.repository.server.ts`.
- [X] T054 [US1] Require T004 before UI work. Add same-origin session inspection and bootstrap in `taskflow/src/features/auth/auth.api.ts` and serialize identity changes with a locked reread in `taskflow/src/features/auth/identity-lock.utils.ts`.
- [X] T055 [US1] Gate access on verified cookie readback in `taskflow/src/features/auth/hooks/useWorkspaceSession.ts`. Block uncertain writes and expose actionable retry without replacing a valid identity after an outage.
- [X] T056 [US1] Scope private keys by user and generation in `taskflow/src/queryKeys.ts` and update fixtures in `taskflow/src/pages/renderPage.test-utils.tsx`. Leave health independent.
- [X] T057 [P] [US1] Send captured context and qualifying activity headers in `taskflow/src/features/projects/projects.api.ts` and `taskflow/src/features/issues/issues.api.ts`. Distinguish session and context failures before business conflicts.
- [X] T058 [P] [US1] Render busy, unavailable and retry states in `taskflow/src/features/auth/components/WorkspaceGate.tsx` with hidden decorative skeletons and named controls. Verify blocked submission in T047.
- [X] T059 [P] [US1] Thread the verified view through `taskflow/src/features/projects/hooks/useProjects.ts` and `taskflow/src/features/projects/hooks/useCreateProject.ts`. Scope cache updates and preserve drafts on failure.
- [X] T060 [P] [US1] Bind `taskflow/src/features/issues/hooks/useIssues.ts` and `taskflow/src/features/issues/hooks/useSaveIssue.ts` to verified keys and form context. Pass T049 for scoped conflict recovery.
- [X] T061 [US1] Compose the gate and pass the verified view into project and issue trees from `taskflow/src/pages/WorkspacePage.tsx` and `taskflow/src/pages/ProjectIssuesPage.tsx`. Keep health independently usable.
- [X] T062 [US1] **Green** Rerun T045–T050 and T032–T036. Verify SC-001 and first-access SC-008 with the restart and retry steps in `specs/001-authentication-authorization/quickstart.md`.

## Phase 5 · US3 · Understand access loss and protect my work (P1)

**Independent test** Lose one profile's cookie and try its saved URL. In another populated profile link credentials once, compare all fields and replay the old cookie. Repeat with failed and competing claims.

- [X] T063 [P] [US3] Test AC-07 and AC-08 in `taskflow/e2e/anonymous-loss.spec.ts`. Verify fresh ID, empty list, retained rows, no recovery by URL or supplied IDs and continued validity of a separately retained valid credential.
- [X] T064 [P] [US3] Test keyboard linking, absent logout, warning topics, no recovery disclosure, paste and autofill on both pages and widths in `taskflow/e2e/link-ui.spec.ts` (AC-09, AC-22).
- [X] T065 [P] [US3] Exercise AC-12 on both form and direct POST in `taskflow/e2e/link-validation.spec.ts`. Include empty, malformed, 254/255 addresses, dots, plus tags, 14/15/128/129 code points, spaces, emoji, malformed Unicode and blocked values.
- [X] T066 [P] [US3] Test link POST in `taskflow/e2e/link.spec.ts` (AC-11, AC-13, AC-14). Compare full snapshots, user count, fresh salted hashes, rotation, replay, normalized duplicate and sign-in offer (SEC-01–05).
- [X] T067 [P] [US3] Inject partial failure and race independent connections in `taskflow/src/server/auth/link.repository.test.ts` (AC-15, AC-32). Cover same normalized email across users and all three same-session variants with one winner, rollback and retry.
- [X] T068 [P] [US3] Test competing tabs, delayed responses and draft preservation in `taskflow/e2e/link-race.spec.ts`. Require refreshed winner state and no credential overwrite or automatic resubmission (AC-31, AC-32). Distinguish T067 rollback from a committed link with a lost reply. With the replacement cookie persisted, revalidate the same registered user and workspace (AC-15a). Without it, prove the revoked credential grants no access, mask private content, explain registration may have completed and offer explicit sign-in (AC-15b). Assert one registration and unchanged user count. Reject automatic bootstrap and replay. Stop at the sign-in offer until T080.
- [X] T069 [US3] **Red** Write and run the anonymous glyph cases from T105 before building the control. Run T063–T068 and add link to `taskflow/e2e/privacy.spec.ts`. Add failure cases to `taskflow/src/server/auth/blocklist.test.ts` for corrupt or missing lists. Verify missing blocklist fails closed and submissions leave no secrets in logs, Query history, browser storage or devtools.
- [X] T070 [P] [US3] Share HTML email validation, normalized key derivation and exact Unicode password validation in `taskflow/src/shared/utils/credentials.utils.ts`. Check T065 vectors.
- [X] T071 [P] [US3] Load the reviewed, checksum-verified offline digest index in `taskflow/src/server/auth/blocklist.server.ts`. Verify unavailable and corrupt sources reject linking without network access.
- [X] T072 [P] [US3] Implement bounded salted Argon2id hashing with the reviewed parameters in `taskflow/src/server/auth/password.server.ts`. Verify distinct encodings for equal input outside transactions.
- [X] T073 [US3] Conditionally register, revoke and replace in one transaction in `taskflow/src/server/auth/link.repository.server.ts`. Distinguish email collision from already-linked replay and infrastructure errors. Pass T067.
- [X] T074 [US3] Enforce anonymous context, validation, admission before expensive work and post-commit rotation in `taskflow/src/server/auth/link.handlers.ts` and inject via `taskflow/src/routes/api/auth.link.ts`. Verify direct T065–T066 cases.
- [X] T075 [US3] Add ephemeral link submission in `taskflow/src/features/auth/hooks/useLink.ts` via `taskflow/src/features/auth/auth.api.ts`. Lock, reread, revalidate uncertain outcomes and refresh competing tabs without retaining credentials. If the original anonymous session remains valid after rollback, preserve access and allow explicit retry (AC-15). After a committed link, restore the registered workspace on successful revalidation with the replacement cookie (AC-15a). If the old session is revoked and no replacement persisted, keep work masked, explain registration may have completed and offer explicit sign-in without bootstrap or replay (AC-15b).
- [X] T076 [US3] Broadcast only invalidation and preserve same-user drafts for review across rotation in `taskflow/src/features/auth/hooks/useWorkspaceSession.ts`. Verify T068 never silently replays a form.
- [X] T077 [US3] Build the named anonymous action with the approved decorative glyph, an independent accessible name and inline loss warning in `taskflow/src/features/auth/components/AccountControl.tsx`. Compose it on both pages in `taskflow/src/pages/WorkspacePage.tsx` and `taskflow/src/pages/ProjectIssuesPage.tsx`. Pass the anonymous glyph cases from T069.
- [X] T078 [US3] Implement `taskflow/src/features/auth/components/LinkForm.tsx` with associated errors, disclosure, pending guard, duplicate sign-in offer and already-linked feedback. Verify T064–T065.
- [X] T079 [US3] **Green** Rerun T063–T069 and the resource matrix after real linking per `specs/001-authentication-authorization/quickstart.md`. Verify AC-08 via T063 for SC-004 and confirm anonymous SC-006. Verify the US3 portion of SC-002 through the AC-15b sign-in offer. Complete recovery at T094.

## Phase 6 · US4 · Return to an account or switch safely (P1)

**Independent test** Seed a registered owner and a separate anonymous profile. Exercise cancellation, linking and explicit switch on separate fixtures. Delay a save and a read across the switch.

- [X] T080 [P] [US4] Test sign-in POST and browser recovery in `taskflow/e2e/sign-in.spec.ts` (AC-16–18). Cover second browser, cleared cookies, changed blocklist, exact spaces, unknown and incorrect parity, rotation and independent refresh. Independently reproduce the AC-15b lost reply without the replacement cookie in a fresh fixture. Sign in explicitly with the linked credentials. Verify the original user ID, unchanged workspace and unchanged user count.
- [X] T081 [P] [US4] Test all saved-work choices, failed sign-in, drafts and pending-only cases in `taskflow/e2e/switch.spec.ts` (AC-27). Assert no merge or deletion.
- [X] T082 [P] [US4] Race a committed save or rotation against verification in `taskflow/src/server/auth/sign-in.repository.test.ts`. Assert consent and context rechecks, equal-cost unknown-user verification and rollback.
- [X] T083 [P] [US4] Delay reads, saves and callbacks on both pages across tabs in `taskflow/e2e/stale-identity.spec.ts` (AC-31). Inspect stale form rejection, masked content, cleared caches and owner-specific drafts. At switch initiation in the current tab and on invalidation in sibling tabs, assert immediate masking and blocked controls before any interaction or late result, throughout delayed revalidation and after failure. Repeat with delayed and dropped notifications and check the 5-second bound from server revocation (SC-005).
- [X] T084 [US4] **Red** Write and run restoration cases from T103 against a seeded revoked session before implementing history handling. Run T080–T083 and extend `taskflow/e2e/privacy.spec.ts` for sign-in, signed-out context, loss confirmation and secret redaction.
- [X] T085 [US4] Add exact password and equal-cost dummy verification outside locks to `taskflow/src/server/auth/password.server.ts`. Ignore the link blocklist and verify generic failures.
- [X] T086 [US4] Recheck initiating context and committed work after verification in `taskflow/src/server/auth/sign-in.repository.server.ts`. Atomically replace only the initiating session on success. Pass T082.
- [X] T087 [US4] Validate anonymous or signed-out requests and admit before verification in `taskflow/src/server/auth/sign-in.handlers.ts`. Inject in `taskflow/src/routes/api/auth.sign-in.ts` and verify T080 error equivalence.
- [X] T088 [US4] Implement ephemeral locked sign-in in `taskflow/src/features/auth/hooks/useSignIn.ts` through `taskflow/src/features/auth/auth.api.ts`. Recheck uncertain outcomes before retry.
- [X] T089 [US4] Immediately mask private content and block controls at switch initiation, on uncertainty or sibling invalidation before interaction or late results, and when hidden or on pagehide before suspension or history restoration. Keep both protections through delays and failures until successful revalidation. Revalidate on pageshow, focus and visibility return, cancel and purge old private queries and mutations in `taskflow/src/features/auth/hooks/useWorkspaceSession.ts`. Reset owner-specific views on switch. Enforce the 5-second masking deadline from revocation on both logout and switch even without notifications. Background validation must never renew inactivity or let a delayed reply extend visibility.
- [X] T090 [P] [US4] Discard delayed project results and callbacks by generation in `taskflow/src/features/projects/hooks/useProjects.ts` and `taskflow/src/features/projects/hooks/useCreateProject.ts`. Reject stale submissions without retry.
- [X] T091 [P] [US4] Apply generation checks to issue reads and saves in `taskflow/src/features/issues/hooks/useIssues.ts` and `taskflow/src/features/issues/hooks/useSaveIssue.ts`. Verify no stale reconciliation or revision retry.
- [X] T092 [US4] Build `taskflow/src/features/auth/components/SignInForm.tsx` and connect anonymous, duplicate-email and signed-out entry points in `taskflow/src/features/auth/components/AccountControl.tsx` and `taskflow/src/features/auth/components/WorkspaceGate.tsx`.
- [X] T093 [US4] Implement saved-work-only cancel, link and explicit permanent-loss confirmation in `taskflow/src/features/auth/components/SwitchWarning.tsx`. Handle newly committed work reported by the server before resubmission.
- [X] T094 [US4] **Green** Rerun T080–T084, T068, T063 and T032–T036 per `specs/001-authentication-authorization/quickstart.md`. Verify SC-003 and complete SC-002 with real AC-15b sign-in recovery via T080. Complete SC-004 across both states, including AC-08 and cross-owner AC-31 with both tabs still open.

## Phase 7 · US6 · Retry after an attempt limit (P1)

**Independent test** Fill each budget separately using seeded profiles and a controlled clock. Mix link and sign-in on one address and retry at the first permitted instant.

- [X] T095 [P] [US6] Test bootstrap, link and sign-in over HTTP in `taskflow/e2e/limits.spec.ts` (AC-23, AC-24). Cover failed passwords, duplicate claims, unknown addresses, free session reuse, shared IP and unaffected scopes. Compare integer Retry-After, snapshots and absence of Set-Cookie.
- [X] T096 [P] [US6] Test accessible wait and deliberate retry for all three flows in `taskflow/e2e/retry.spec.ts`. Check independent actions remain available and rejected retries do not extend the wait.
- [X] T097 [US6] **Red** Run T095–T096 alongside `taskflow/src/server/auth/attempts.test.ts`. Retain passing foundation checks and identify missing response or UI behavior.
- [X] T098 [US6] Map exhausted admission to the shared rate_limited response in `taskflow/src/server/auth/limits.server.ts`. Use it from `taskflow/src/server/auth/session.handlers.ts`, `taskflow/src/server/auth/link.handlers.ts` and `taskflow/src/server/auth/sign-in.handlers.ts`. Pass T095.
- [X] T099 [US6] Parse wait seconds in `taskflow/src/features/auth/auth.api.ts` and expose per-action retry state in `taskflow/src/features/auth/hooks/useRetryAfter.ts` without replaying credentials.
- [X] T100 [US6] Render accessible wait and retry in `taskflow/src/features/auth/components/RetryNotice.tsx` and integrate in `taskflow/src/features/auth/components/WorkspaceGate.tsx`, `taskflow/src/features/auth/components/LinkForm.tsx` and `taskflow/src/features/auth/components/SignInForm.tsx`.
- [X] T101 [US6] **Green** Rerun T011 and T095–T096 against `specs/001-authentication-authorization/data-model.md`. Confirm SC-007 for all four limits including simultaneous admissions and recovery.

## Phase 8 · US5 · Recognize my account state and end access (P1)

**Independent test** Use two signed-in browsers with multiple tabs in one. Log out with capacity available and exhausted. Navigate back and test each expiry boundary independently.

- [X] T102 [P] [US5] Test logout POST in `taskflow/e2e/logout.spec.ts` for anonymous denial, registered 204, revocation, hint persistence, reload under 429, independent browser access, sign-in during wait and successful later bootstrap (AC-19, AC-23).
- [X] T103 [P] [US5] Test history restoration, open tabs, delayed responses and old credential replay in `taskflow/e2e/logout-history.spec.ts` (AC-20, SEC-02, SEC-06). Assert immediate masking and blocked workspace controls at logout initiation and on sibling invalidation before interaction or late results and before page suspension. Verify no private content or enabled workspace controls during history restoration, delayed revalidation or failed revalidation. Delay or drop the logout notification and verify masking and blocked controls within 5 seconds of server revocation (SC-005).
- [X] T104 [P] [US5] Test AC-30 with controlled time in `taskflow/e2e/expiry.spec.ts`. Verify masking, expired write denial, fresh anonymous restart and registered choice without automatic creation. Exercise both options.
- [X] T105 [P] [US5] Test state-specific actions after linking and sign-in, decorative approved glyph, independent accessible name and keyboard focus on both pages at both widths in `taskflow/e2e/account-control.spec.ts` (AC-10, AC-21).
- [X] T106 [US5] **Red** Run T102–T105 and add logout to `taskflow/e2e/privacy.spec.ts`. Verify missing logout, masking or choice behavior before changes.
- [X] T107 [US5] Commit current registered session revocation independently in `taskflow/src/server/auth/logout.repository.server.ts`. Verify another session survives and failed revocation preserves access.
- [X] T108 [US5] Validate logout and emit cookie expiry plus signed-out hint only after commit in `taskflow/src/server/auth/logout.handlers.ts`. Inject via `taskflow/src/routes/api/auth.logout.ts`. Pass direct T102 cases.
- [X] T109 [US5] Immediately mask private content and block controls when logout starts. Serialize logout, broadcast invalidation, purge private state and separately request explicit bootstrap in `taskflow/src/features/auth/hooks/useLogout.ts` via `taskflow/src/features/auth/auth.api.ts`. Revalidate lost replies before retry.
- [X] T110 [US5] Schedule masking at expiry and refresh deadlines on successful foreground activity in `taskflow/src/features/auth/hooks/useWorkspaceSession.ts`. Revalidate against server time before resuming.
- [X] T111 [P] [US5] Offer sign-in and explicit anonymous start after registered expiry, invalid credentials or logout in `taskflow/src/features/auth/components/WorkspaceGate.tsx`. Keep sign-in available during creation waits.
- [X] T112 [P] [US5] Extend T077’s approved decorative glyph and independent accessible name to the registered state and expose only appropriate actions in `taskflow/src/features/auth/components/AccountControl.tsx`. Verify both states with T105 and check attribution against `specs/001-authentication-authorization/design.md`.
- [X] T113 [US5] **Green** Run T010, T102–T106 and T064 against `specs/001-authentication-authorization/quickstart.md`. Confirm SC-005 and SC-006 including zero private items after Back.

## Phase 9 · US7 · Protect existing records during adoption (P1)

**Independent test** Upgrade a disposable legacy database, compare complete snapshots through refusals and successful assignment, then test access as recipient and nonrecipient. Repeat setup on a blank file.

- [X] T114 [P] [US7] Test both command modes in `taskflow/scripts/assign-legacy.test.ts` against the operator contract. Cover invalid modes, selectors, unknown and anonymous recipients, sanitized counts, conflict IDs, exit codes and empty rerun.
- [X] T115 [P] [US7] Test both collision classes, old null keys, changed preflight, concurrent creation or assignment and injected mid-batch failure in `taskflow/src/server/projects/legacy.repository.test.ts`. Compare complete snapshots on rollback.
- [X] T116 [P] [US7] Test AC-33 in `taskflow/e2e/adoption.spec.ts` with isolated fresh and upgraded fixtures. Verify hidden legacy work before assignment, no HTTP claim path and recipient-only read/write after offline apply and restart.
- [X] T117 [US7] **Red** Run T114–T116 per `specs/001-authentication-authorization/contracts/operator.md`. Use a test-only no-op command adapter until the CLI exists. Confirm missing assignment through unchanged membership counts and retain migration regressions. Confirm Vitest discovers and executes T114 with `bun run test scripts/assign-legacy.test.ts` and records a behavioral failure against the adapter. An empty run or discovery failure does not count.
- [X] T118 [US7] Implement read-only preflight in `taskflow/src/server/projects/legacy.repository.server.ts` using T039 normalization across the full unassigned set and registered recipient. Return all conflicting IDs locally.
- [X] T119 [US7] Serialize apply in `taskflow/src/server/projects/legacy.repository.server.ts`. Recheck recipient and full preflight under write access, insert all memberships or none and pass T115.
- [X] T120 [US7] Implement strict local invocation and sanitized reporting in `taskflow/scripts/assign-legacy.ts`. Register assign:legacy in `taskflow/package.json` and pass T114 with the same protected TASKFLOW_DB selection as setup.
- [X] T121 [US7] **Green** Run T008 and T114–T116. Rehearse stopped-server backup, independent recipient confirmation, check, apply, empty rerun, protected restart and restore per `specs/001-authentication-authorization/quickstart.md`. Confirm SC-008 without exposing the prior build.

## Phase 10 · Polish and cross-cutting verification

- [x] T122 [P] Update `docs/PRODUCT.md` and `docs/DOMAIN.md` for implemented account flows, loss, workspace uniqueness, unverified email and assignment. Check scope against FR-01 through FR-17.
- [x] T123 [P] Reconcile `docs/ARCHITECTURE.md` and `docs/assets/authentication-data-model.md` with actual routes, scoped keys, transactions and schema. Cross-check both ADRs.
- [x] T124 [P] Document local-only operation, encrypted provisioning, expiry risk, backup, assignment and recovery after new writes in `docs/SECURITY.md`. Verify no secrets or real recipient IDs appear.
- [x] T125 [P] Update `docs/ENGINEERING.md`, `docs/TESTING.md`, `README.md` and `taskflow/README.md` for setup, matching database selection, authenticated smoke, test isolation and safe diagnostics. Verify instructions on a clean disposable install.
- [ ] T126 [P] Review both pages and widths against `specs/001-authentication-authorization/design.md` and `docs/ENGINEERING.md`. Record WCAG 2.2 AA keyboard, focus, naming, error association, loading, warnings and glyph results.
- [x] T127 Run `bun run ci` from `taskflow/` using `taskflow/package.json`. Require build, lint, format, types, Vitest and Playwright with zero failures or skips. Reproduce and fix regressions test-first. Confirm the full Vitest run executes T114 and `bun run typecheck --listFiles` includes both `taskflow/scripts/assign-legacy.ts` and `taskflow/scripts/assign-legacy.test.ts`.
- [x] T128 Exercise the built loopback Bun server on a disposable file per `specs/001-authentication-authorization/quickstart.md`. Record actual peer, cookie and origin behavior, project 201/409/list, issue lifecycle, hash cost and SQLite contention.
- [x] T129 Audit SEC-01 through SEC-07 on success and failure against `specs/001-authentication-authorization/contracts/http.md`. Check storage, logs, traces, cache, headers, health, SSR, browser bundles and replay. Record only sanitized results.
- [ ] T130 Map AC-01 through AC-33, SC-001 through SC-008 and security results to passing evidence in `specs/001-authentication-authorization/verification.md`. Review boundaries and outstanding approvals before merge. Require recorded human approver, target and exact revision before any production deployment.

## Dependencies and execution order

```text
Setup (T004 gates UI only) → Foundation → US2 → US1 → US3 → US4 → US6 → US5
                         US2 → US7 (seeded recipient)
US5 + US7 → final verification
```

US2 protects every method before US1 enables workspace entry. US3 establishes credentials for US4. US6 exercises all three admission paths before US5 uses throttled bootstrap after logout. Foundation tests cover expiry, limits and migration before their first production use. US7 can branch after US2 using seeded accounts and direct requests. Run its full interactive rehearsal after US3. Keep migrations and operator work on separate disposable files.

## Parallel execution examples

Start each batch after its preceding prerequisites. Join before the next dependent task. Run browser suites serially on a shared port.

| Phase | Independent batches |
| --- | --- |
| Setup | T002–T006 after baseline. T007 needs T003 and T006. |
| Foundation | T008–T014 for tests, then T023–T027 after migration rehearsal. |
| US2 | T032–T036 for tests, T039 with T040 after authorization, T042 with T043 after repository work. |
| US1 | T045–T049 for tests, T057 with T058 after scoped keys, T059 with T060 after client changes. |
| US3 | T063–T068 for tests, T070–T072 after red. |
| US4 | T080–T083 for tests, T090 with T091 after invalidation. |
| US6 | T095 HTTP checks with T096 browser feedback. |
| US5 | T102–T105 for tests, T111 with T112 after lifecycle work. |
| US7 | T114 CLI checks, T115 transaction races and T116 adoption journeys. |
| Polish | T122–T126 on separate guides and design evidence before CI. |

## Implementation strategy

Use setup, foundation, US2 and US1 as the first internal demo on disposable data. Verify private anonymous work and restart before adding credentials. Then verify linking, return, throttling and logout incrementally, rerunning earlier journeys after each change. Rehearse adoption separately. **All seven P1 stories are required for the local MVP.** No checkpoint authorizes deployment.
