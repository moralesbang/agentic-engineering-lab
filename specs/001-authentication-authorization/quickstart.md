# Authentication validation guide

Never point these checks at live data.

## Prepare a disposable instance

Use Bun 1.4.5 and Node 24. Run from taskflow/ in a clean test environment with ports 4173 and 4198 free. Playwright provisions its own disposable authentication inputs for both Vite and the built Bun adoption tests.

```sh
set -e
validation_dir="$(mktemp -d)"
export TASKFLOW_DB="$validation_dir/validation.db"
bun install --frozen-lockfile
bun run setup
bunx playwright install chromium
bun run ci
```

Keep Vitest files isolated per test and Playwright on its dedicated smoke.db. Isolate attempt windows between scenarios without changing production limits. Use the page context's request client for authenticated setup. Keep unrelated profiles isolated. Generate credentials in memory and disable sensitive traces and recordings. CI must pass build, lint, formatting, types, Vitest and Playwright without skips.

## Exercise the built server

For interactive checks, keep the disposable TASKFLOW_DB above. Follow [local provisioning](../../taskflow/README.md#run-locally) starting at the archive download with TASKFLOW_BLOCKLIST set to a new path in the validation directory. Use `bun scripts/local-inputs.ts start` instead of the dev command. The Playwright inputs expire when its run ends.

Use the printed 127.0.0.1 origin and [HTTP contract](contracts/http.md). Inspect counts with a local database client without printing secrets. Use real requests for persistence and controlled clocks and barriers in integration tests for boundaries and races.

1. Visit /health alone. Expect zero users. Direct GET /api/projects returns 401. Open / in two tabs simultaneously. Expect one user and one usable session. Create a project (201), repeat with case and spacing changes (409) and reload (200 list). Create, assign, clear, start, complete and reopen an issue. Verify revision increments and persisted order after browser restart.
2. In another profile create the same project name successfully. Compare missing, foreign and mismatched requests including stale PATCH. Expect identical 404 and unchanged rows. Race two valid same-revision edits as owner. Expect one success and one 409. Repeat access checks after registration.
3. Exercise email lengths 254/255, passwords 14/15/128/129 code points, spaces, emoji and blocked values on form and API. Race links in shared and independent profiles. Verify one winner, preserved records and unusable prior credential. Check failed link rollback. Confirm exact sign-in after a blocklist update.
4. Switch from saved anonymous work. Try cancel, linking and explicit confirmation separately. Delay reads and writes in another tab. Verify no stale result or write crosses users. Log out, navigate back and check an independently signed-in browser. Repeat with provisioning exhausted. Confirm sign-in remains available.
5. Use the [model limits](data-model.md) to test one instant before and exactly at each deadline, foreground renewal, background inactivity and all four rolling windows. Verify 429 seconds and retry after capacity returns. Test blocked cookies and unavailable persistence, then restore and retry. Inspect SEC-01–07 per the [traceability matrix](verification.md#security-checks), including cross-origin rejection and redaction on errors.
6. Review both page types at desktop and mobile widths against approved Astra 6.3 designs. Verify WCAG 2.2 AA, keyboard focus, accessible names, associated errors, warnings, glyph attribution and loading behavior.

## Rehearse adoption separately

Stop the server. Set TASKFLOW_DB to the absolute path of a separate disposable backup of a pre-authentication SQLite fixture with old null keys and related issues. Run `bun run setup` to apply the in-place migration, then `bun scripts/local-inputs.ts start` with inputs for that disposable instance. Verify all legacy records remain hidden from first visitors. Link a test recipient and set RECIPIENT to its stable ID. Stop the server and run the [operator check and apply commands](contracts/operator.md). Exercise anonymous refusal and both conflict cases on separate fixtures. Compare counts and all retained fields before and after. On a clean fixture, apply once and rerun for zero remaining work. Restart and verify only the recipient has access. Rehearse [backup recovery](data-model.md) before any real upgrade.
