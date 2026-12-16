# TaskFlow authentication and workspace ownership

**Draft for product review** · Local MVP · No implementation changes

People can start tracking projects without signing up. Linking an email and
password gives them a way back into the same workspace after losing a browser
session. Each workspace is private to its owner.

## Scope and terminology

- An **instance** is one TaskFlow server and its selected SQLite database.
  Keep the [local deployment boundary](../SECURITY.md) and
  [existing architecture](../adr/0001-architecture.md). Two browsers on the
  same computer can reach the same instance. A separate installation has
  independent accounts and data.
- A **user** has a stable internal ID and one workspace. An **anonymous user**
  has no credentials beyond the session. A **registered user** has linked
  an email and password. Both can perform the same project and issue operations.
- A **session** grants access to one user. Browser contexts sharing the same
  cookie store and application origin share the active session. Anyone using
  that profile can access its active workspace.
- **Linking** adds credentials to the current user. **Signing in** switches
  to an existing registered user. Neither operation merges workspaces.
- **Losing access** means the browser can no longer authenticate as that user.
  **Deletion** removes stored records. Clearing browser data does not send a
  deletion request or invalidate a copy of a credential held elsewhere.

Remote device access remains a future objective requiring a separate deployment
and security review. This release excludes synchronization between installations,
account merging, collaboration, roles, two-factor authentication, social login,
magic links and other sign-in methods.

## Product decisions for review

The following defaults define the expected behavior throughout this draft.
On 2026-12-16 the product owner [approved the session limits, password length
and four attempt budgets](../../specs/001-authentication-authorization/spec.md#assumptions)
and accepted the risk of permanent anonymous access loss after 365 days of
inactivity. The remaining credential rules are still proposals.

| ID | Proposed decision |
| --- | --- |
| D-01 | Store workspaces on the local instance. Support returning users in another browser connected to that instance. |
| D-02 | Use a persistent browser session. Isolated profiles and private cookie stores start independently. |
| D-03 | Registration stays optional indefinitely. Renew anonymous sessions on activity, subject to the inactivity limit below. |
| D-04 | An anonymous user who loses the only valid credential cannot reclaim the account. Retain inaccessible records pending a separate deletion policy. No automatic deletion in this release. |
| D-05 | Offer logout only to registered users. Logout ends the current session across its tabs. Other signed-in browsers remain active. |
| D-06 | Reject an already linked email without changing either account. Offer sign-in. |
| D-07 | Before switching away from a nonempty anonymous workspace, offer cancel, link or explicit confirmation of permanent access loss. Switch only after successful authentication. |
| D-08 | Accept email without verification. Treat it solely as a login identifier. Another person could register that address first. |
| D-09 | Exclude password recovery and credential changes from this release. Disclose the recovery limitation before linking. |
| D-10 | Only the owner can access projects. Issues inherit ownership. Project names are unique within a workspace. Assignee labels grant no access. |
| D-11 | Require the local operator to explicitly assign existing projects and their issues to a designated owner before making those records accessible. |
| D-12 | Apply the approved session and abuse limits below. Expiry of the only anonymous credential permanently ends access to the workspace. |

## Policy details

### Credentials and sessions

- Trim surrounding email whitespace and compare addresses case-insensitively.
  Accept a single valid HTML email input value, required, up to 254 characters.
  Preserve dots and plus tags. Enforce the same rules on the server.
- Accept passwords of 15–128 Unicode code points inclusive, including spaces.
  Preserve the submitted value without trimming or truncation. Reject common
  and compromised passwords using a local blocklist. Permit paste and autofill.
- Anonymous sessions expire after **365 days of inactivity**. Registered
  sessions expire after **30 days of inactivity or 90 days from sign-in or
  linking**, whichever comes first. Expire at the boundary. Successful
  user-initiated workspace requests renew inactivity timers. Background
  polling and health checks do not.
- Missing, expired or invalid credentials must never redirect an outstanding
  write to a different workspace. Re-establish identity before resuming work.
  A failed connection alone must never replace a valid session.

### Abuse limits

Count attempts in rolling windows. Apply each budget independently. The first
request above a budget receives HTTP 429 with a Retry-After value in seconds.
Rejected requests do not extend the window. Allow requests again when all
applicable budgets have capacity.

| Operation | Approved budget | Scope |
| --- | --- | --- |
| Create anonymous identity | 20 per hour | Source IP |
| Link credentials | 5 per 15 minutes | Anonymous user |
| Sign in | 10 per 15 minutes | Normalized email, including unknown addresses |
| Link or sign in, combined | 60 per 15 minutes | Source IP |

Local browsers may share one loopback address. Verify the shared limit with
multiple profiles. Reusing a session consumes no anonymous creation budget.

## Functional requirements and traceability

Each row specifies a required behavior and its acceptance tests. The final
rows cover failure handling and existing data discovered during review.

| ID | Required behavior | Acceptance criteria |
| --- | --- | --- |
| FR-01 | Provision one anonymous identity on first workspace access. | AC-01, AC-02, AC-06, AC-29 |
| FR-02 | Allow the full project and issue workflow without registration. | AC-03 |
| FR-03 | Preserve the current identity across visits while its session is valid. | AC-04, AC-30 |
| FR-04 | Share identity and synchronize account changes across tabs and windows. | AC-05, AC-06, AC-20, AC-31 |
| FR-05 | Prevent anonymous recovery after credential loss. | AC-07, AC-08, AC-30 |
| FR-06 | Keep an accessible linking action visible only to anonymous users. | AC-09, AC-10 |
| FR-07 | Link email and password without a name or verification step. | AC-11, AC-12, AC-13, AC-32 |
| FR-08 | Convert the current account atomically, preserving identity and data. | AC-14, AC-15, AC-31 |
| FR-09 | Allow returning users to sign in from any supported browser on the instance. | AC-16, AC-17, AC-18 |
| FR-10 | Allow registered users to end the current session. | AC-19, AC-20 |
| FR-11 | Display a licensed default account icon. | AC-21 |
| FR-12 | Explain anonymous access loss and recovery limitations. | AC-22, AC-27 |
| FR-13 | Limit provisioning, linking and sign-in attempts. | AC-23, AC-24 |
| FR-14 | Enforce workspace ownership on every resource operation. | AC-25, AC-26, AC-28 |
| FR-15 | Protect existing anonymous work during account switching. | AC-27, AC-31 |
| FR-16 | Handle blocked storage and unavailable persistence without losing work. | AC-15, AC-29 |
| FR-17 | Protect pre-existing data until ownership is explicitly assigned. | AC-33 |

## Acceptance criteria

### Anonymous use and continuity

- **AC-01** — Opening the workspace without credentials creates an anonymous
  user and establishes a session before data access. Visiting only the health
  page or health API creates no user.
- **AC-02** — Reloading with a valid session returns the same user ID and
  leaves the user count unchanged.
- **AC-03** — Without entering credentials, create a project and issue, set
  and clear its assignee, start, complete and reopen it. Reload and verify
  the saved state. No registration step interrupts the workflow.
- **AC-04** — Close and reopen a regular browser with a valid persisted
  session. The same projects and issues appear.
- **AC-05** — Open another tab and window sharing the session. Both see the
  same workspace after refresh. A fresh isolated profile sees none of it.
- **AC-06** — Open two first-visit tabs simultaneously. Both use one
  anonymous account before accepting writes. A project created in either
  tab appears in the other after refresh.
- **AC-07** — Clear the only anonymous credential and reopen the workspace.
  A new ID and empty workspace appear. The original records remain stored.
- **AC-08** — A saved URL, previous user ID or project ID cannot restore the
  lost account or reveal its resources to the new identity.

### Linking and returning

- **AC-09** — On workspace and issue pages, an anonymous user can see, focus
  and activate the named linking control by keyboard at desktop and mobile
  widths. The registered logout action is absent.
- **AC-10** — After linking or signing in, both pages hide the linking
  control and expose logout.
- **AC-11** — Submit an available email and compliant password. The same
  user becomes registered immediately. No name field, verification message
  or confirmation link is required.
- **AC-12** — Test empty, malformed and overlength email values, blocked
  passwords and lengths 14, 15, 128 and 129. Accept only compliant inputs.
  Direct requests enforce the same rules. Rejection identifies the invalid
  field and preserves the anonymous session and data.
- **AC-13** — Try linking a previously registered email with changed case
  or surrounding whitespace. Reject the attempt, offer sign-in and disclose
  no account details. Both workspaces and existing credentials remain intact.
- **AC-14** — Compare the user ID, project and issue IDs, names, descriptions,
  assignments, statuses, revisions and timestamps before and after linking.
  All match. The user count is unchanged.
- **AC-15** — Interrupt persistence during linking. No partial registration
  remains. The original session works after recovery and retry succeeds once.
- **AC-16** — From a second browser on the same instance, choose sign-in and
  submit valid credentials. The registered workspace appears. Changes made
  there are visible in the first browser after refresh.
- **AC-17** — Clear a registered session and sign in again. All saved data
  remains accessible to the original user.
- **AC-18** — Unknown email and incorrect password produce the same status
  and generic error. Neither changes the active identity or its workspace.

### Logout, account controls and warnings

- **AC-19** — Log out of one registered browser. The server rejects reuse
  of that session, the browser opens a fresh anonymous workspace and a
  separately authenticated browser retains access.
- **AC-20** — After logout, check open tabs, browser history and a delayed
  response from the old session. Previously loaded private data disappears
  and cannot reappear through navigation or stale responses.
- **AC-21** — Both account states display the approved default glyph.
  Its source and license are documented. The control has an accessible name
  independent of the decorative glyph.
- **AC-22** — The anonymous linking prompt includes an inline, non-blocking
  warning about clearing browser data, inactivity expiry and permanent loss
  of access. It explains how to return after linking. Before submission,
  the form discloses that forgotten passwords cannot be reset.

### Abuse prevention and ownership

- **AC-23** — For each budget, isolate the other limits and submit the
  allowed number of attempts within the window. The next attempt returns
  429 with Retry-After and performs no account or session change.
- **AC-24** — Verify that a different scope with available capacity can
  proceed. Advance the clock until the oldest counted attempt leaves the
  window. A valid retry succeeds when all applicable limits permit it.
- **AC-25** — With separate workspaces, list projects and issues as each
  owner. Only owned data appears. Repeat for anonymous and registered users,
  including an assignee label matching another user's email.
- **AC-26** — Use another owner's IDs directly to read a project, list or
  create issues, change status or edit assignments. Return the same 404 as
  for a missing resource and make no changes. Repeat with mismatched project
  and issue IDs. Reject caller-supplied ownership overrides.

### Account transitions, failures and migration

- **AC-27** — Start sign-in with a nonempty anonymous workspace. Cancel
  keeps the workspace, link opens the linking form and confirmation permits
  sign-in. Failed sign-in preserves access. Successful sign-in ends the old
  anonymous session without transferring its data. An empty workspace needs
  no warning.
- **AC-28** — Two owners can each create a project with the same name.
  Within one workspace, names differing only in case or surrounding whitespace
  still conflict. The response reveals nothing about other workspaces.
- **AC-29** — Block session storage or make the database unavailable on first
  access. Show an actionable error and prevent workspace writes. Restore the
  dependency and retry. One usable identity results. An existing valid session
  survives a transient database failure.
- **AC-30** — Test each expiry limit immediately before and at its boundary.
  Only valid sessions resume. Verify the inactivity reset and absolute cap
  independently. An expired write fails without mutation. On reopening,
  apply AC-07 for anonymous users and offer sign-in for registered users.
- **AC-31** — Link in one tab and verify the other reflects the new account
  state without losing work. After switching users, reject submissions from
  stale forms and discard late responses. No write crosses owners.
- **AC-32** — Race two anonymous accounts linking the same normalized email.
  Exactly one succeeds. The other retains its original anonymous workspace.
- **AC-33** — Start with an existing database containing projects and issues.
  No first visitor can claim or read unassigned records. After explicit local
  operator assignment, only the designated owner sees them. Preserve IDs,
  relationships and metadata. On a name conflict, stop before changing any
  records and report the conflict to the operator. A fresh database needs
  no assignment.

## Security and release checks

| ID | Required verification |
| --- | --- |
| SEC-01 | Inspect storage after registration. Passwords use salted, adaptive password hashing. No plaintext or reversible passwords are retained. |
| SEC-02 | Rotate the session credential on linking and sign-in. Replay the previous credential after either transition, expiry or logout and verify it grants no access. |
| SEC-03 | Use host-only, HttpOnly, SameSite cookies. Require Secure over HTTPS. Keep local HTTP restricted to loopback. Authentication must never require a token in a URL or browser script storage. |
| SEC-04 | Attempt cross-origin state changes including sign-in, linking and logout without valid CSRF protection. Reject them without changing identity or data. |
| SEC-05 | Inspect logs, URLs, error messages, health output and response bodies on success and failure. Exclude passwords, hashes, session secrets, unrelated users' identifiers, database paths and stack traces. Return the current email only to its owner. |
| SEC-06 | Verify private responses use Cache-Control no-store. Test identity changes with cached pages and pending requests as in AC-20 and AC-31. |
| SEC-07 | Exercise protected endpoints with absent, invalid and expired credentials. Deny access before returning data or applying mutations. Derive ownership from the validated session. |

Security references include OWASP guidance on [authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html),
[session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html),
[authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
and [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## Design and delivery constraints

1. Before UI implementation, obtain approval for an **Astra 6.3** design
   covering anonymous and registered navigation, linking, sign-in, account
   switching, logout, warnings, validation, throttling, expiry and failures
   at mobile and desktop widths.
2. Verify WCAG 2.2 AA for account flows, including keyboard operation,
   visible focus, accessible names and programmatically associated errors.
3. Follow the [repository guide](../../AGENTS.md) and
   [engineering checks](../ENGINEERING.md). Cover ownership and session
   failures in server tests and account transitions in browser tests.
   Run `bun run ci` from `taskflow/` when implementing the feature.
4. Update the product, security, domain and architecture guides when the
   feature ships. The current guides describe the unauthenticated application.
