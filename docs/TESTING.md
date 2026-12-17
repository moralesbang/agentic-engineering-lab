# TaskFlow testing guide

## Plan regression coverage

For each acceptance criterion, identify what changes and which existing behavior must
survive. Record intentional changes in the specification before updating expectations.
Choose the smallest test that reliably detects the failure. Keep an end-to-end test for
each critical user journey under [Principle X](../.specify/memory/constitution.md#x-prevent-regressions).

| Risk | Where to test | Example |
| --- | --- | --- |
| Business rule | Vitest unit test beside the rule | Reject an invalid status transition |
| UI state | Vitest component test beside the view | Preserve a draft after a failed save |
| Persistence | Vitest repository test with disposable SQLite | Only one writer can save a given revision |
| User journey | Playwright in `taskflow/e2e/` | Create a project, reload and find it again |

Smoke tests exercise the essential paths quickly. Regression tests protect previously
accepted behavior, including past defects. One test can serve both purposes. The current
[Playwright suite](../taskflow/e2e/smoke.spec.ts) runs in full without tag filters.

## Fix a confirmed defect

1. Record the starting state, action, expected result and observed failure.
2. Write or extend an automated test before changing production code. Run it against
   the unfixed code and confirm the assertion fails for the reported reason.
3. Fix the defect, rerun the test and keep it in the suite. For rejected writes,
   verify that stored data remains unchanged.
4. Run the full suite before merge. Include the failing scenario and passing checks
   in the pull request so reviewers can trace the fix to its regression test.

For example, the [issue repository tests](../taskflow/src/server/issues/issues.repository.test.ts)
exercise competing writes against SQLite. The browser test simulates a 409 to verify
refresh and retry. A simulated conflict alone cannot detect a missing database revision
check.

## Isolate browser tests

Run `bun run build` first. Adoption checks start the built Bun server on loopback port 4198 using fresh and upgraded files. The regular test server uses disposable key and index inputs. Use `bun run test scripts/assign-legacy.test.ts` for operator tests. Never run them against real data.

- Use Playwright's per-test `page` and `request` fixtures. Create prerequisites through
  the API when setup is outside the journey. Exercise the action under test in the UI.
- The [test server](../taskflow/playwright.config.ts) uses port 4173 and `smoke.db`.
  Each run gets a temporary database. Rows persist between tests in that run.
  Use unique records and scope assertions to the current test.
- The [authentication fixture](../taskflow/e2e/auth.fixture.ts) clears attempt
  counters before each acceptance test. Keep one worker because these tests also
  inspect database snapshots and inject temporary failures. Use the page request
  client for shared cookies and a separate profile for another user. Keep credentials
  in memory and leave traces, screenshots and videos off for authentication tests.
  See the [verification results](../specs/001-authentication-authorization/qa-results.md)
  for the historical baseline and subsequent verification.
- For delayed session checks, install the browser clock before navigation and pause
  after the initial project appears. Hold the real session reply across the change
  of owner, then advance through the masking deadline before releasing it.
- Use real requests for persistence checks. Intercept requests within a test to
  reproduce delays or errors. Remove the interception before testing real recovery.
- Follow the [component checks](ENGINEERING.md#component-checks) for selectors.
  Wait for observable state with Playwright assertions instead of fixed sleeps.

## Run and investigate

After [setup](ENGINEERING.md#first-checkout), run these commands from `taskflow/`.
Install Chromium with `bunx playwright install chromium` before the first browser run.

| Command | Purpose |
| --- | --- |
| `bun run test src/server/issues/issues.repository.test.ts` | Check issue persistence |
| `bun run test:e2e --grep "stale revision"` | Exercise conflict recovery |
| `bun run test:e2e` | Run all browser and API scenarios |
| `bun run test:summary` | Run both suites with live counts and a combined summary |
| `bun run ci` | Run the full pre-merge verification |

`bun run test:summary` runs Playwright even if Vitest fails. It exits with code 1
if tests fail or a suite cannot finish. A partial total excludes missing results.
Run the affected suite directly for individual failure details.

For intermittent failures, save a sanitized assertion. Keep recordings off. Run
`bun run test:e2e --grep "stale revision" --repeat-each=5` to investigate
conflict recovery. Compare isolated and full runs for shared data, timing assumptions
and unhandled requests. Fix the cause, repeat the scenario and rerun the full suite.
Keep the merge blocked while the failure is unexplained. Never skip the test, relax
its assertions or rely on retries to make CI pass.

[TaskFlow CI](../.github/workflows/taskflow.yml) runs the full suite on pull requests
targeting `main` and pushes to `main`. A focused local run only verifies the selected
cases.
