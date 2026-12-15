# Browser HTTP contract

Keep same-origin Fetch, JSON wire types in taskflow/src/contracts/ and thin file routes. All responses including errors, redirects and private HTML use Cache-Control no-store. Render no private SSR payload. Health remains public and session-independent.

## Request policy

- A host-only, Path=/, HttpOnly, SameSite=Lax persistent cookie carries the opaque Lucia-style session ID and secret pair. Set Secure on HTTPS. Allow HTTP only on 127.0.0.1. Use an instance-specific cookie name, no Domain, and a browser lifetime longer than inactivity (proposed 395 days, renewed on successful foreground activity for anonymous sessions). Only server time grants access. Keep expired registered credentials recognizable for the choice screen. If the browser removes all evidence, treat the visit as fresh.
- Scope credential cookie names by generation to prevent delayed anonymous renewal overwriting a replacement. Expire the previous name on successful rotation or logout. Resolve by digest, ignore revoked generations when a valid successor is present, reject ambiguous active credentials. Maintain a separate persistent HttpOnly signed-out hint after logout so a reload during throttling stays signed out. Clear on successful session issuance. A hint never authenticates.
- Require exact configured Host and Origin and `X-TaskFlow-Request: 1` on all changes, including bootstrap, plus application/json. Deny missing or foreign origins, cross-site fetch metadata and credentialed cross-origin access. Never trust proxy headers. Require the same custom header and same-origin Fetch metadata for a foreground GET to count as activity. Only successful explicit navigation, reload, manual data refresh and user saves qualify. Mark those requests `X-TaskFlow-Activity: user`. No renewal for prefetch, polling, automatic refetch, session inspection, errors or health.
- Require `X-TaskFlow-Context` on protected writes, link, logout and sign-in. Send the public contextId captured at form creation, or literal signed-out for sign-in without an active session. Compare to the current session inside the transaction. This value grants no access. Send it on browser private reads too and reject mismatches. Never retry stale writes. Serialize browser bootstrap, link, sign-in and logout under the same origin lock, rechecking state after acquisition.
- On direct resource requests resolve the session first (401 for missing, invalid, revoked or expired regardless of ID). Reject CSRF violations with 403, wrong media with 415 and malformed or unknown fields including owner overrides with 400. With a valid session reject wrong or absent required context with 409 context_changed. For well-formed requests check scope before any business conflict. A database failure returns generic 503, leaves existing cookies untouched and blocks workspace access.

## Account endpoints

Active view is `{state: "anonymous" | "registered", userId, contextId, hasSavedWork, expiresAt}` plus email only for the current registered owner. IDs are strings, hasSavedWork is a boolean based on committed membership existence, expiresAt is ISO UTC. Signed-out view is `{state: "signed_out", reason: "fresh" | "anonymous_expired" | "registered_expired" | "logout" | "invalid"}`. No secrets in JSON.

| Endpoint | Body | Successful result and special cases |
| --- | --- | --- |
| GET /api/auth/session | none | 200 active or signed-out view. No creation or renewal. |
| POST /api/auth/bootstrap | {explicit: boolean} | 200 active reuse or 201 new anonymous view. Auto-start on fresh or anonymous expiry. Require explicit choice on registered expiry, logout or invalid credential (409 choice_required otherwise). Logout flow may separately request explicit bootstrap. Verify cookie with a subsequent session GET before enabling writes. |
| POST /api/auth/link | {email: string, password: string} | 200 same user registered with rotated cookie. Anonymous required. 400 invalid_fields with field errors, 409 email_taken offers sign-in. A competing request with the just-linked credential or already registered same user gets 409 already_linked and refreshes. No Set-Cookie on failure. |
| POST /api/auth/sign-in | {email: string, password: string, confirmLoss: boolean} | 200 rotated registered view. Accept anonymous or signed-out context. 409 loss_confirmation_required if saved anonymous work exists and consent is absent. Recheck after verification before switching. Unknown email and incorrect password both give 401 invalid_credentials with identical generic text and preserve current access. |
| POST /api/auth/logout | {} | Registered only. 204 after revoking this session and expiring its cookie. Anonymous gets 403. Fresh anonymous creation is a separate request. |

Account errors use `{error: string, code: string, fields?: {email?: string, password?: string}}`. Use 401 session_required for missing required access, 403 forbidden, 400 invalid_fields, 415 unsupported_media, 503 unavailable and 429 rate_limited with integer Retry-After seconds per [budgets](../data-model.md). Check limits before costly verification. No failed transition replaces a cookie. Never echo submitted values.

## Project, issue and health endpoints

Preserve [Project](../../../taskflow/src/contracts/projects.contract.ts), [Issue](../../../taskflow/src/contracts/issues.contract.ts) and [Health](../../../taskflow/src/contracts/health.contract.ts) fields and raw response shapes. No standalone project detail API exists. Project selection uses the scoped list and nested issue collection.

| Request | Input | Success |
| --- | --- | --- |
| GET /api/projects | none | 200 Project[] for current memberships |
| POST /api/projects | ProjectInput | 201 Project and atomic owner membership. Duplicate in this workspace only gives 409. |
| GET /api/projects/{projectId}/issues | none | 200 Issue[] including empty for an owned project |
| POST /api/projects/{projectId}/issues | CreateIssue | 201 Issue at todo, revision 0 |
| PATCH /api/projects/{projectId}/issues/{issueId} | UpdateIssue with nonnegative safe integer revision and exactly one of status or nullable assignee | 200 saved Issue, increment once. Stale revision or forbidden transition gives 409 only in scope. |
| GET /api/health | none | 200 ok/connected or 503 unavailable/unavailable. Probe schema readability without returning project data. |

Preserve descending creation time then ID and existing trimming, blank-to-null and transition rules. Missing, unassigned, foreign and mismatched targets all return 404 with exactly `{"error":"Project or issue not found."}`. Keep existing resource error envelopes with error text. Add code for session_required, forbidden, context_changed and unavailable. Handle context_changed before duplicate-name or revision recovery. No public membership or assignment endpoint.
