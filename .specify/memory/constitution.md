# TaskFlow Constitution

## Core Principles

### I. Preserve architectural boundaries

TaskFlow MUST maintain the local modular monolith defined in
[ADR 0001](../../docs/adr/0001-architecture.md) until a documented decision replaces it.
Within `taskflow/src/`, changes MUST respect these boundaries.

- Keep routes thin. Compose independent features in `pages/`. Access HTTP clients through
  feature hooks that own TanStack Query operations and use the shared query key factory.
- Define public JSON types in `contracts/` and reusable UI and utilities in `shared/`.
  Neither directory may import features or pages.
- API routes inject repositories into handlers in `server/<feature>/`. Handlers validate
  requests and shape responses. Repositories own persistence. Keep the Prisma client and
  SQLite URL in `server/db/` so storage details stay out of the browser.

### II. Define acceptance criteria before implementation

Before implementation begins, the feature specification MUST describe observable outcomes
for each user scenario, including relevant failure cases and boundary conditions. Each
criterion MUST identify the starting state, action and expected result so a reviewer can
determine whether the feature passes.

### III. Test critical business rules first

For any new or changed rule affecting data integrity, permissions or valid state changes,
developers MUST write a failing automated test, confirm it fails for the intended reason,
implement the smallest change that passes, then refactor with tests passing. This includes
project name uniqueness, issue transitions and stale revision rejection. Tests MUST cover
both permitted and rejected cases, including preservation of stored data on rejection.

### IV. Enforce authorization on the server

The server MUST authorize every protected read and write against the verified caller,
requested action and target resource before granting access. Deny access by default.
Client controls, supplied IDs and assignee names MUST NOT confer permissions. Issue
operations MUST enforce project scope even in local mode. Before enabling shared access,
define ownership, authenticate callers and test allowed and denied requests directly
against the API.

### V. Never store plaintext credentials

Credentials MUST never be stored in plaintext, including in source, configuration files,
databases, logs or test artifacts. Store passwords only as salted, adaptive hashes.
Keep recoverable secrets in a protected secret store with encryption at rest. Credentials
MUST stay out of version control, browser bundles and error responses.

### VI. Prefer established security libraries

Use maintained libraries or platform facilities for authentication, password hashing,
cryptography and session management. Before introducing custom security code for these
functions, the author MUST document why established options are inadequate, identify the
risks and obtain security review. TaskFlow-specific access rules remain the server's
responsibility.

### VII. Require automated verification for every feature

Every feature MUST include automated tests for its acceptance criteria and pass
`bun run ci` from `taskflow/` before merge. The production build, lint, formatting,
type checks, Vitest suite and Playwright tests MUST all pass. Report failed or skipped
checks and resolve them before marking the feature complete.

### VIII. Justify architectural changes

Before changing an architectural boundary, dependency direction, persistence model or
deployment topology, the author MUST document the problem, alternatives, decision and
trade-offs. Update affected guides. When replacing an architecture decision record (ADR),
add a numbered record in `docs/adr/` and link both records to each other so reviewers can
trace the decision.

### IX. Require human approval for production deployment

Every production deployment MUST have explicit human approval before execution. Record
the approver, target environment and exact revision or artifact in the release record.
Approval applies only to that release and target. Automated checks alone MUST NOT trigger
a production deployment.

### X. Prevent regressions

Changes MUST preserve accepted behavior unless the specification explicitly revises it.
For every confirmed defect, developers MUST reproduce the failure in an automated test
before implementing the fix and retain the passing test afterward. Critical user journeys
MUST have end-to-end coverage.

Tests MUST be deterministic, isolated and independent of execution order. All regression
tests MUST run and pass in CI before merge. Contributors MUST NOT disable tests or weaken
assertions to obtain a passing build. These rules keep past failures reproducible and
protect existing workflows as features evolve.

## Local Security Boundaries

TaskFlow currently has no sign-in or authorization checks. Development and production
servers MUST bind to `127.0.0.1`. Public tunnels and port forwarding are prohibited.
Changing this boundary requires the access controls in Principle IV and the architectural
review in Principle VIII.

Keep SQLite files, sidecars and local environment files out of version control and public
assets. Project and issue writes MUST require JSON. Project, issue and health responses
MUST disable caching. Database errors MUST omit paths, queries, stack traces and private
data. Follow the [security guide](../../docs/SECURITY.md) when selecting a database.

## Development and Review

1. During planning, map acceptance criteria to tests, identify critical rules and record
   any proposed changes to the [architecture](../../docs/ARCHITECTURE.md).
2. Keep Vitest tests beside the code and browser journeys in `taskflow/e2e/`. For UI
   changes, follow the [component checks](../../docs/ENGINEERING.md#component-checks).
   Test accessible controls and observable behavior without relying on incidental copy.
3. Include migrations with schema changes. After server integration changes, verify the
   production build against a disposable database as described in the
   [engineering guide](../../docs/ENGINEERING.md#verify-a-change).
4. Before merge, reviewers MUST check the acceptance criteria against test results,
   review affected boundaries and confirm that required decisions and guides are current.

## Governance

This constitution governs TaskFlow plans, changes and releases. It takes precedence
over conflicting project guidance. Authors MUST identify conflicts during planning.
Reviewers MUST block noncompliant changes until corrected or an amendment takes effect.

Propose amendments in a pull request with the rationale, affected principles, impact on
existing work and any migration steps. A human maintainer MUST approve the amendment
before adoption. Update the version, last amended date and affected guidance on adoption.
Preserve the original ratification date.

Use semantic versioning. Increment MAJOR for incompatible changes or removal of a
principle, MINOR for new principles or materially expanded guidance, and PATCH for
clarifications that leave obligations unchanged.

**Version**: 1.1.0 | **Ratified**: 2026-12-15 | **Last Amended**: 2026-12-15
