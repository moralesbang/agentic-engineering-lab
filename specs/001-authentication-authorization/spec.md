# Feature Specification: TaskFlow authentication and authorization

**Feature Branch**: `chore/spec-kit-getting-started` (existing checkout)

**Created**: 2026-12-15

**Status**: Ready for planning · Local MVP

**Input**: [TaskFlow authentication and workspace ownership](../../docs/specs/003-authentication.md)

People can track projects immediately, keep their work private and optionally
link an email and password to return after losing a browser session. Each user
owns one workspace. Linking adds credentials to the current user. Signing in
opens an existing registered user's workspace.
Neither action combines workspaces.

The source identifiers below preserve traceability. All stories are required for
this release. P1 indicates that none is optional. The source gives no relative
priority or delivery sequence.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start working without registration (Priority: P1)

As a first-time visitor, I want to start a project immediately and continue
working across tabs and visits without creating a password.

**Why this priority** — Registration must remain optional indefinitely.

**Independent Test** — Start with a fresh browser profile, complete the issue
workflow, then compare a reopened window with a separate profile.

**Acceptance Scenarios**

1. **AC-01** — **Given** a fresh browser profile or one with all session evidence cleared, **when** I first open the workspace, **then** TaskFlow creates an anonymous user and establishes a session before data access. Visiting only the health page or health API creates no user.
2. **AC-02** — **Given** a valid session, **when** I reload, **then** my user ID stays the same and the user count does not increase.
3. **AC-03** — **Given** anonymous access, **when** I create a project and an issue, set and clear its assignee, start, complete and reopen it, **then** the saved state survives reload and no registration step interrupts me.
4. **AC-04** — **Given** a valid persisted session, **when** I close and reopen a regular browser, **then** I see the same projects and issues.
5. **AC-05** — **Given** an active workspace, **when** I refresh another tab and window sharing the session, **then** both show the same workspace. A fresh isolated profile sees none of it.
6. **AC-06** — **Given** two tabs sharing a fresh profile, **when** both open the workspace simultaneously, **then** they use one anonymous account before either accepts writes. A project created in either appears in the other after refresh.
7. **AC-29** — **Given** blocked session storage or an unavailable database on first access, **when** I try to work, **then** I see an actionable error and cannot save changes. Restoring access and retrying yields one usable identity. An existing valid session survives a transient failure.

### User Story 2 - Keep projects private (Priority: P1)

As a workspace owner, I want to be the only person who can view or change
my projects and issues, even if someone else knows their identifiers.

**Why this priority** — Privacy applies from the first anonymous visit.

**Independent Test** — Use separate owners in both account states. Compare
their lists and try the same operations with owned, foreign and missing records.

**Acceptance Scenarios**

1. **AC-25** — **Given** separate workspaces, **when** each owner lists projects and issues, **then** each sees only their own data. Repeat for anonymous and registered owners, including an assignee label equal to another user's email.
2. **AC-26** — **Given** a valid session and an otherwise valid request that passes context checks, **when** I read a project, list or create its issues, change an issue's status or edit its assignment, **then** foreign, unassigned and mismatched targets return the same 404 status and body as missing targets. Nothing changes. Repeat with a foreign issue ID under my own project and with mismatched IDs across my own projects. A stale revision or disallowed transition returns 409 only when I own the specified project and the issue belongs to it. TaskFlow rejects ownership overrides.
   - **Given** a valid session, **when** an otherwise valid request supplies a stale context or omits a required context, **then** TaskFlow returns 409 `context_changed` with the same body for owned, foreign, unassigned, mismatched and missing targets. No target information is disclosed and nothing changes. A missing, invalid, revoked or expired session always returns 401 regardless of context or target.
3. **AC-28** — **Given** a project name in one workspace, **when** another owner uses that name, **then** creation succeeds. Within one workspace, case or surrounding whitespace differences still conflict. The result reveals nothing about other workspaces.

### User Story 3 - Understand access loss and protect my work (Priority: P1)

As an anonymous user, I want to know when access can be lost and link
credentials without starting over.

**Why this priority** — Losing the only anonymous credential is irreversible.

**Independent Test** — Compare a populated workspace before and after linking.
Use separate anonymous users to test credential loss, invalid inputs, interrupted
registration and competing claims to the same email.

**Acceptance Scenarios**

1. **AC-09** — **Given** anonymous access, **when** I visit the workspace and issue pages at desktop and mobile widths, **then** I can see, focus and activate the named linking control by keyboard. Logout is absent.
2. **AC-22** — **Given** the anonymous linking prompt, **when** I review it, **then** an inline, non-blocking warning explains clearing browser data, inactivity expiry, permanent loss of access and how to return after linking. Before submitting, I learn that forgotten passwords cannot be reset.
3. **AC-07** — **Given** my only anonymous credential, **when** I clear it and reopen the workspace, **then** I get a new ID and an empty workspace. The original records remain stored.
4. **AC-08** — **Given** that new identity, **when** I use a saved URL, previous user ID or project ID, **then** I cannot reclaim the lost account or see its resources.
5. **AC-11** — **Given** an available email and compliant password, **when** I link them, **then** the same user becomes registered immediately without a name field, verification message or confirmation link.
6. **AC-12** — **Given** an anonymous workspace, **when** I submit through the form or directly, **then** the same credential rules apply. Test empty and malformed addresses, valid addresses at 254 characters and overlength values at 255. Reject a blocked password even at an allowed length. Test 14, 15, 128 and 129 Unicode code points, including spaces and an emoji such as 😀 that counts as one code point. Only compliant inputs succeed. Rejection identifies the invalid field and preserves the session and data.
7. **AC-13** — **Given** an already linked email, **when** I try linking it with different case or surrounding whitespace, **then** TaskFlow refuses, offers sign-in and reveals no account details. Both workspaces and existing credentials stay intact.
8. **AC-14** — **Given** existing projects and issues, **when** linking succeeds, **then** user, project and issue IDs, names, titles, descriptions, assignments, statuses, revisions and timestamps all match their prior values. The user count stays the same.
9. **AC-15** — **Given** a linking attempt, **when** persistence fails partway through, **then** no partial registration remains. After recovery the original session works and retrying completes registration exactly once.
   - **AC-15a** — **Given** registration commits but I lose the response after the browser stores the replacement cookie, **when** TaskFlow revalidates the session, **then** I see the same workspace as a registered user without replaying the submission or creating another registration.
   - **AC-15b** — **Given** registration commits but the response is lost before the browser stores the replacement cookie, **when** TaskFlow revalidates the session, **then** the revoked credential cannot restore access. Keep private data masked, explain that registration may have completed and offer manual sign-in. Do not automatically start an anonymous workspace or replay registration. Successful sign-in restores the same user and workspace.
10. **AC-32** — **Given** two anonymous accounts, **when** both try to link the same normalized email concurrently, **then** exactly one succeeds. The other receives the duplicate-email outcome in AC-13 and keeps its anonymous session and workspace.
    - **Given** two tabs sharing one anonymous session, **when** both submit valid credentials concurrently, **then** only the first successful submission sets the credentials and replaces the session. The other tab reports that registration already finished and refreshes the account view using the new session. It cannot overwrite credentials, end the new session or change workspace data. Repeat with identical submissions, different passwords for the same email and different available emails.

### User Story 4 - Return to an account or switch safely (Priority: P1)

As a returning user, I want to open my registered workspace from another
browser on the same instance and decide what to do with any anonymous work first.

**Why this priority** — Returning to saved work must protect both owners' data.

**Independent Test** — Start with a registered account and another browser
containing anonymous work. Exercise each choice before switching and check
both browsers, including forms left open during the change.

**Acceptance Scenarios**

1. **AC-16** — **Given** a second browser on the same instance, **when** I choose sign-in and submit valid credentials, **then** the registered workspace appears. Changes there appear in the first browser after refresh. Repeat after adding the registered password to the local blocklist. The same password still succeeds.
2. **AC-17** — **Given** a cleared registered session, **when** I sign in again, **then** I regain access as the original user to all saved data.
3. **AC-18** — **Given** an active workspace, **when** I try an unknown email or an incorrect password, **then** both failures give the same status and generic error. Neither changes my active identity or workspace. Repeat with a password that differs only by a leading or trailing space.
4. **AC-27** — **Given** an anonymous workspace with saved work, **when** I start sign-in, **then** I see a warning and can cancel and stay, open the linking form or explicitly confirm permanent loss of access and proceed. Failure preserves access. Only successful sign-in ends the old anonymous session, transferring no data. With no saved work, I see no switching warning, even if I have unsaved drafts or pending saves. The protections in AC-31 still apply.
5. **AC-31** — **Given** two tabs sharing a session, **when** I link in one, **then** the other reflects the new state without losing work, including after a competing submission (AC-32). Keep drafts only for explicit review after confirming the same owner. Never replay a submission. When I switch owners, apply the masking, interaction and validation rules in AC-20 from the start of the switch in my tab. Other active tabs must hide the previous owner’s data and block interaction immediately on invalidation and no later than 5 seconds after the server revokes the old session, even if the notification never arrives. Discard old drafts and late responses and reject stale submissions. No write crosses owners.

### User Story 5 - Recognize my account state and end access (Priority: P1)

As a person using a shared browser, I want to recognize my account controls
and end the current registered session without disconnecting other browsers.

**Why this priority** — Anyone using the same profile can access its active workspace.

**Independent Test** — Sign into two browsers, open several tabs in one,
log out there and revisit earlier pages. Separately exercise each expiry boundary.

**Acceptance Scenarios**

1. **AC-21** — **Given** either account state, **when** I inspect the account control, **then** it displays the approved default glyph with documented source and license. Its accessible name is independent of the decorative glyph.
2. **AC-10** — **Given** successful linking or sign-in, **when** I view the workspace and issue pages, **then** both hide linking and expose logout.
3. **AC-19** — **Given** two separately signed-in browsers, **when** I log out in one, **then** the old session cannot be reused and the other browser retains access. The logged-out browser opens a fresh anonymous workspace when creation is allowed. If the shared creation limit blocks it, I remain signed out, see how long to wait and can choose sign-in or retry. I can sign in during the wait if sign-in limits permit. Retrying creation once capacity returns opens a fresh anonymous workspace.
4. **AC-20** — **Given** open tabs, history entries and a delayed response from the old session, **when** I start logout, **then** my tab immediately masks private data and disables workspace interaction while logout is pending. Other active tabs sharing the session do the same immediately upon invalidation, before further interaction or display of private results. Even if the notification is delayed or lost, masking and blocking must take effect within 5 seconds of server revocation. Hide private data and disable controls before suspension or history caching. All affected tabs, including hidden, resumed and restored tabs, stay masked and disabled until the current session is successfully validated, even if validation stalls or fails. Late responses cannot restore old private data. An independently signed-in browser retains access.
5. **AC-30** — **Given** each session limit below, **when** I try to resume immediately before and exactly at the boundary, **then** only a still-valid session resumes. Test inactivity renewal separately from the absolute cap. An expired write changes nothing. On reopening after anonymous expiry, follow AC-07. If TaskFlow can still recognize an expired registered session, hide private data and keep me signed out. Offer sign-in to recover my workspace or an explicit choice to start an empty anonymous workspace. Create no anonymous user until I choose that option, subject to AC-23. If all session evidence has been cleared, follow AC-01 instead. Signing in still recovers the registered workspace (AC-17).

### User Story 6 - Retry after an attempt limit (Priority: P1)

As a local user, I want to know when I can retry after too many attempts
without a rejected attempt changing my account.

**Why this priority** — Several local browser profiles may share an address and a limit.

**Independent Test** — Exercise each budget separately, then combine sign-in
and linking across profiles sharing one address.

**Acceptance Scenarios**

1. **AC-23** — **Given** capacity in every other budget, **when** I use the entire allowance in one window, **then** the next attempt returns HTTP 429 with Retry-After in seconds and changes no account or session. After logout, this limit applies to the new anonymous identity request. Rejection leaves the previous session revoked (AC-19).
2. **AC-24** — **Given** a full budget, **when** a different scope has capacity in all applicable budgets, **then** it can proceed. Once the oldest counted attempt leaves the rolling window, a valid retry succeeds if every applicable budget permits it. Rejected attempts do not prolong the wait.

### User Story 7 - Protect existing records during adoption (Priority: P1)

As the local operator, I want to assign existing work to a registered owner so
that the first visitor cannot claim it.

**Why this priority** — Existing projects and issues must stay private and intact.

**Independent Test** — Compare all unassigned records before and after assignment.
Test an anonymous recipient, duplicate names among unassigned projects and a
conflict with the recipient's workspace separately. Also check a fresh installation.

**Acceptance Scenarios**

1. **AC-33** — **Given** pre-existing unassigned projects, **when** visitors open the workspace, **then** they cannot claim, read or change those projects or their issues. Only the local operator can assign the entire set to one registered user. On success only that owner gains access, with IDs, relationships and metadata preserved. An anonymous recipient or a name conflict leaves every record unchanged. Check normalized names both among unassigned projects and against the recipient's projects. Report conflicts to the operator before any change. A fresh database needs no assignment.

### Edge Cases

- **Identity in doubt** — A missing, invalid or expired credential blocks pending writes. Re-establish identity before resuming. Never redirect a pending write to a different workspace. A connection failure alone cannot replace a valid session (AC-29–AC-31).
- **Concurrent actions** — Shared first visits converge on one identity. Competing claims to an email or concurrent attempts to register one user have one winner. A late failure cannot replace the winning session. A late result from a prior owner cannot restore private data (AC-06, AC-20, AC-31, AC-32).
- **Shared address, separate profiles** — Isolation of workspace data still applies when profiles share an attempt budget. Reusing a session consumes no anonymous creation allowance (AC-05, AC-23, AC-24).
- **Access versus deletion** — Clearing browser data neither deletes records nor invalidates a credential copy held elsewhere. Anonymous loss is permanent when the last valid credential is gone (AC-07, AC-08).

## Requirements *(mandatory)*

### Functional Requirements

Each row is required. The last column includes the source's acceptance mapping and the clarified cases.

| ID | TaskFlow must | Acceptance criteria |
| --- | --- | --- |
| FR-01 | Establish one anonymous identity on first workspace access. | AC-01, AC-02, AC-06, AC-29 |
| FR-02 | Allow the full project and issue workflow without registration. | AC-03 |
| FR-03 | Preserve the current identity while its session is valid. When registered expiry is recognizable, wait for the user to choose sign-in or anonymous access. | AC-04, AC-30 |
| FR-04 | Share identity and synchronize account changes across tabs and windows using the same session. | AC-05, AC-06, AC-20, AC-31 |
| FR-05 | Prevent anonymous recovery after loss of the only valid credential. | AC-07, AC-08, AC-30 |
| FR-06 | Keep an accessible linking action visible only to anonymous users. | AC-09, AC-10 |
| FR-07 | Allow linking with email and password alone, without verification. Reject passwords on the local blocklist when linking. | AC-11, AC-12, AC-13, AC-32 |
| FR-08 | Register the current user exactly once in an all-or-nothing change. Preserve identity and data. Concurrent submissions cannot overwrite the winning credentials or session. | AC-14, AC-15, AC-31, AC-32 |
| FR-09 | Allow returning users to sign in from any supported browser on the same instance, even if the blocklist has since changed. | AC-16, AC-17, AC-18 |
| FR-10 | End the current session on registered logout even when a fresh anonymous workspace cannot yet open. Offer sign-in and retry in that case. | AC-19, AC-20 |
| FR-11 | Display a licensed default account icon. | AC-21 |
| FR-12 | Explain anonymous access loss and recovery limitations. | AC-22, AC-27 |
| FR-13 | Limit anonymous provisioning, linking and sign-in attempts. | AC-23, AC-24 |
| FR-14 | Require a valid session for every project and issue read or write. Check project ownership and, for an existing issue, membership in that project before reporting conflicts. | AC-25, AC-26, AC-28 |
| FR-15 | Warn before switching away from saved anonymous work. Prevent stale submissions from crossing owners regardless of saved work. | AC-27, AC-31 |
| FR-16 | Handle blocked storage and unavailable persistence without losing work. | AC-15, AC-29 |
| FR-17 | Protect unassigned projects and issues until the local operator explicitly assigns all of them to one registered owner in a single all-or-nothing operation. | AC-33 |

### Key Entities

- **Instance** — One local TaskFlow server and its selected database. Two browsers on that computer can reach it. Each separate installation has independent accounts and data.
- **User and workspace** — A stable user ID identifies the sole owner of one workspace. An anonymous user has only a session credential. A registered user has linked an email and password. Both have identical project and issue capabilities.
- **Session** — Access to one user. Browser contexts sharing the same cookie store and application origin share the active session. Anyone using that profile can access the active workspace.
- **Project and issue** — New projects belong to the active user's workspace. Pre-existing projects without an owner remain inaccessible until assignment. Issues inherit access from their project. An assignee is a display label and grants no access.
- **Login email** — An unverified identifier for a registered user on one instance. Possession of the mailbox is never established. Someone else could register the address first.

### Business rules and scope

| Source | Rule |
| --- | --- |
| D-01 | Keep work on the local instance. Returning users can use another browser connected to that instance. |
| D-02 | Persist browser sessions. Isolated profiles and private cookie stores start independently. |
| D-03 | Keep registration optional indefinitely. Renew anonymous access on qualifying activity within the inactivity limit. |
| D-04 | Losing the only valid anonymous credential prevents reclaiming the account. Retain inaccessible records pending a separate deletion policy. No automatic deletion in this release. |
| D-05 | Offer logout only to registered users. End the current session across its tabs. Keep separately signed-in browsers active. If anonymous creation is limited, show the wait and offer sign-in and retry after logout. |
| D-06 | Reject an already linked email, leave both accounts unchanged and offer sign-in. |
| D-07 | Only saved work triggers the anonymous switching warning. Unsaved drafts and pending saves alone do not count. When warning, offer cancel, link or explicit confirmation of permanent access loss. Switch only on successful authentication. |
| D-08 | Accept email without verification solely as a login identifier. |
| D-09 | Exclude password recovery and credential changes. Disclose the lack of recovery before linking. |
| D-10 | Only the owner may access projects and their issues. Project names are unique within each workspace. Assignment grants no rights. |
| D-11 | Assign all unassigned projects together. Apply the existing project name comparison rule (trim, normalize to NFC and lowercase) to every name, including older duplicates. |
| D-12 | Apply the credential, session and attempt policies below. The product owner accepted the risk of permanent anonymous access loss after 365 days of inactivity ([approval record](#assumptions)). |

**Outside this release** — Remote device access requires separate deployment and
security review. No synchronization between installations, workspace or account
merging, collaboration, roles, two-factor authentication, social login, magic
links or other sign-in methods. The [local boundary](../../docs/SECURITY.md)
and [existing architecture](../../docs/adr/0001-architecture.md) remain in force.

### Credential and session policies

- **Email** — Require one valid HTML email input value of at most 254 characters. Trim surrounding whitespace and compare without regard to case. Preserve dots and plus tags. Enforce the same rules on direct submissions and in the form.
- **Password** — Accept 15–128 Unicode code points inclusive, including spaces. Preserve the exact submitted value without trimming or truncation. When linking, reject common and compromised passwords using a local blocklist. At sign-in, require the exact registered password without rechecking the blocklist. Allow paste and autofill.
- **Anonymous expiry** — Expire at 365 days of inactivity.
- **Registered expiry** — Expire at the earlier of 30 days of inactivity and 90 days from sign-in or linking. When the expired session is recognizable, start an anonymous workspace only by explicit choice (AC-30).
- **Renewal** — Only successful user-initiated workspace requests reset inactivity. Background polling and health checks never count. Expire exactly at each boundary. Activity cannot extend the absolute cap.

### Attempt budgets

Count attempts in independent rolling windows. The first request above any
applicable budget receives HTTP 429 and a Retry-After value in seconds. Rejected
requests do not extend the window. Allow requests again once every applicable
budget has capacity. Verify shared limits across profiles on the same loopback
address.

| Operation | Allowed attempts | Counted together by |
| --- | --- | --- |
| Create anonymous identity | 20 per hour | Source IP address |
| Link credentials | 5 per 15 minutes | Anonymous user |
| Sign in | 10 per 15 minutes | Normalized email, including unknown addresses |
| Link or sign in combined | 60 per 15 minutes | Source IP address |

### Security and release constraints

The [original security and release checks](../../docs/specs/003-authentication.md#security-and-release-checks)
apply in full. These are existing acceptance obligations.

| ID | Verification required for release |
| --- | --- |
| SEC-01 | After registration, inspect storage for salted, adaptive password hashes. No plaintext or reversible passwords may remain. |
| SEC-02 | Replace the session credential on linking and sign-in. Reusing a previous credential after either change, expiry or logout grants no access. |
| SEC-03 | Verify host-only, HttpOnly, SameSite cookies with Secure over HTTPS. Local HTTP stays on loopback. Authentication must never require a token in a URL or browser script storage. |
| SEC-04 | Reject cross-origin changes without valid protection against cross-site request forgery, including sign-in, linking and logout. Identity and data remain unchanged. |
| SEC-05 | On success and failure, inspect logs, URLs, errors, health output and responses. Exclude passwords, hashes, session secrets, unrelated users' identifiers, database paths and stack traces. Return the current email only to its owner. |
| SEC-06 | Verify Cache-Control no-store on private responses. Test cached pages and pending requests during identity changes under AC-20 and AC-31. |
| SEC-07 | Deny protected reads and changes with absent, invalid or expired credentials. For direct project and issue requests, verify HTTP 401 regardless of the target, with no private data, automatic account creation or mutation. Determine ownership from the validated session. |

The [source delivery constraints](../../docs/specs/003-authentication.md#design-and-delivery-constraints)
also apply in full.

1. Obtain approval for an **Astra 6.3** design before UI implementation. Cover anonymous and registered navigation, linking, sign-in, switching, logout, warnings, validation, attempt limits, expiry and failures at mobile and desktop widths.
2. Verify **WCAG 2.2 AA** across account flows, including keyboard operation, visible focus, accessible names and errors programmatically associated with their fields.
3. Follow the [repository guide](../../AGENTS.md) and [engineering checks](../../docs/ENGINEERING.md). Cover ownership and session failures in server tests and account transitions in browser tests. Run `bun run ci` from `taskflow/` during implementation.
4. Update the product, security, domain and architecture guides when the feature ships. They describe current unauthenticated behavior.

## Success Criteria *(mandatory)*

### Measurable Outcomes

These measures count outcomes in the acceptance scenarios.

- **SC-001** — A first-time user completes the entire AC-03 workflow with zero registration interruptions. Two simultaneous first visits in one profile yield exactly one identity (AC-01–AC-06).
- **SC-002** — Linking preserves every field compared in AC-14 and creates zero additional users. If the response is lost after commit, exactly one registration exists and no submission is replayed. The same user and workspace return after revalidation with the replacement cookie or manual sign-in without it. Without that cookie, the old credential grants no access and no anonymous user is created automatically (AC-15a, AC-15b). Each race yields exactly one success, whether two users claim the same email or two tabs register one user (AC-11–AC-15, AC-32).
- **SC-003** — A returning user can see all saved work in both return scenarios, including after a blocklist update. The switching warning appears only for saved anonymous work. No failed attempt or canceled switch changes the active owner or workspace (AC-16–AC-18, AC-27).
- **SC-004** — Across both account states, zero unauthorized reads or changes succeed. Direct project and issue requests check the session first and return 401 for a missing, invalid, revoked or expired session regardless of target. With a valid session and otherwise valid request, a wrong context or missing required context yields identical 409 `context_changed` bodies across owned, foreign, unassigned, mismatched and missing targets with zero disclosure or mutation. After context validation, inaccessible and mismatched targets match missing targets in 404 status and body. Only in-scope requests can report business conflicts (409). Two owners can use the same project name without revealing each other's work (AC-08, AC-25, AC-26, AC-28, AC-31).
- **SC-005** — For logout and owner switches, every other active tab sharing the session hides the former workspace and blocks its controls at the earlier of notification and 5 seconds after server revocation. Zero former private items reappear, including on resume or history restoration. An independently signed-in browser retains access. When anonymous creation is limited, both sign-in and retry are offered without restoring the old session. All three expiry boundaries deny access at the limit. Recognizable registered expiry creates zero anonymous users before an explicit choice (AC-19, AC-20, AC-30, AC-31).
- **SC-006** — Users can operate the appropriate account controls by keyboard on both page types at both screen widths. The linking prompt covers all four topics in AC-22 and the form discloses the lack of password recovery before submission (AC-09, AC-10, AC-21, AC-22).
- **SC-007** — For all four budgets, the first excess attempt leaves accounts and sessions unchanged and communicates when to retry. Valid attempts succeed once all applicable allowances recover (AC-23, AC-24).
- **SC-008** — A retry after first-access recovery yields one usable identity. Visitors see zero unassigned records. Assignment changes zero records for an anonymous recipient or either type of name conflict (AC-29, AC-33).

## Assumptions

- **Product approval · 2026-12-16** — The TaskFlow product owner approved the [session limits and password length](#credential-and-session-policies) for the local MVP (365 days of anonymous inactivity, 30 days of registered inactivity, 90 days maximum for registered sessions and 15–128 Unicode code points per password) and all four [attempt budgets](#attempt-budgets). The product owner accepts that expiry of the only valid anonymous credential after 365 days of inactivity permanently prevents access to that workspace. Stored records remain intact (D-04). This approval covers only those values in the [business draft](../../docs/specs/003-authentication.md). Other credential rules, including the email length limit, remain proposals. The technical security review is separate.
- The [existing project and issue workflow](../../docs/PRODUCT.md) and [domain rules](../../docs/DOMAIN.md) continue within each owner's workspace. The intentional changes are access by verified owner, workspace-scoped project name uniqueness and explicit assignment of existing work.
- Design approval, identification of the approved glyph and its license, and an operator-designated registered owner for any existing records are dependencies. The source does not name the glyph or designate an actual owner.

## Clarifications

### Session 2026-12-16

- Q: How long may an active tab display the old workspace after logout or an owner switch if notification fails? → A: At most 5 seconds from server revocation. Mask and block immediately if notified sooner (AC-20, AC-31, SC-005).

### Session 2026-12-15

- Q: What triggers the anonymous switching warning? → A: Only saved work counts. Drafts and pending saves alone do not trigger it (AC-27, AC-31).
- Q: What if anonymous creation is limited after logout? → A: Show the wait and offer sign-in and retry. Sign-in remains subject to its own applicable limits (AC-19, AC-23, AC-24).
- Q: Who may receive pre-existing records? → A: The operator may assign them only to a registered user (AC-33).
- Q: What should TaskFlow show when a registered session expires and the user returns? → A: Stay signed out and offer sign-in or an explicit choice to start a new anonymous workspace (AC-30).
- Q: Which check takes precedence on direct project and issue requests? → A: Check the session first (401). For otherwise valid requests, check context (409 `context_changed`) before resource scope (404). Report business conflicts (409) only within scope (AC-26, SEC-07).
- Q: Should the local operator assign all existing ownerless projects at once or be able to assign selected projects separately? → A: Assign all unassigned projects and their issues together to one registered owner. Any name conflict blocks the entire assignment (AC-33).
- Q: What should happen at sign-in if a previously accepted password later appears on TaskFlow’s list of blocked passwords? → A: Check the local blocklist only when linking. The exact registered password still works at sign-in (AC-12, AC-16, AC-18).
- Q: What should the second tab show if two tabs try to register the same anonymous workspace at the same time? → A: Only the first successful submission registers the user. The other tab reports that registration is complete and refreshes the account view, even for identical submissions (AC-31, AC-32).
