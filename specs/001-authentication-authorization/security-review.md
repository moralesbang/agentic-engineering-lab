# Principle VI security review · 2026-12-16

**Disposition — Proceed with local implementation under the conditions below.**
An independent Codex review agent performed this design review at the user's
request against the checkout at `062b193`. The review covers [ADR 0002](../../docs/adr/0002-authentication.md),
[research](research.md), [model](data-model.md), [specification](spec.md),
[HTTP](contracts/http.md) and [operator](contracts/operator.md) contracts.
T002 is satisfied at the design stage. The implementation still needs evidence
at T129–T130. No UI approval, production sign-off or human review is implied.

## Why adapt the reference

The [pinned Lucia example](https://github.com/lucia-auth/lucia/blob/e1ef2bc66a070f61813ed03d25c1ba8061c4d9f0/code/auth_session.ts)
uses a random selector, a 32-byte secret and a SHA-256 digest. Its
[code license](https://github.com/lucia-auth/lucia/blob/e1ef2bc66a070f61813ed03d25c1ba8061c4d9f0/code/LICENSE)
is Zero-Clause BSD. The example extends a ten-day lifetime on validation.
TaskFlow needs independent inactivity and absolute deadlines, passive inspection,
and atomic rotation alongside registration. Stateless credentials cannot provide
the required immediate revocation alone. The [library assessment](research.md)
does not establish these guarantees in off-the-shelf middleware. Keep custom
logic limited to policy, persistence and coordination. Use maintained cookie
tooling, platform cryptographic primitives and node-argon2.

## Findings and required verification

| Risk | Conditions for the local implementation | Evidence required |
| --- | --- | --- |
| High · Cookie exposure across ports | [Cookies share a host across ports](https://www.rfc-editor.org/rfc/rfc6265.html#section-8.5). Instance names prevent accidental collisions only. Use trusted local services and a dedicated profile that avoids unrelated loopback apps. Keep server binding on 127.0.0.1. Document this trust assumption in SECURITY.md. A hostile local service or compromised profile falls outside this model. | T009, T016, T124, T128. Check HTTP loopback, HTTPS Secure, host-only, HttpOnly, SameSite=Lax, Path=/ and persistence. |
| High · Cross-origin access | Resolve the configured origin independently of request headers. Verify exact Host, reject foreign Origin and cross-site metadata on private requests. Changes require exact Origin, the custom header and JSON. Ensure Vite and Nitro grant no cross-origin access, including preflight and error paths. Keep resource 401 precedence. Use the transport peer for limits and ignore forwarding headers. | T012, T034, T128–129. Check same-host foreign ports and missing headers. See [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#employing-custom-request-headers-for-ajaxapi). |
| High · Fixation, replay and ambiguous credentials | Mint independent random selector, secret and context on issuance. Validate canonical lengths, hash the decoded secret and compare fixed 32-byte digests with a platform constant-time primitive. Reject duplicate names and ambiguous active identities before selecting a caller. Verify the digest before recognizing expiry or a competing link. A revoked predecessor, hint and context never authorize. Use generation-specific names for renewal and cleanup. | T009, T066–068, T080, T102–103. Exercise delayed Set-Cookie after rotation and logout. See [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). |
| High · Partial writes and lost replies | Under write access recheck credential, context, expiry, action, ownership and all state predicates. Serialize linking, revocation and replacement. Recheck saved-work consent after password verification. Commit logout separately. Set cookies only after known success. Retry only after certain rollback. On uncertainty mask work and revalidate without replay. If the new cookie is absent after linking, offer sign-in and suppress automatic bootstrap. | T013, T035–036, T067–068, T080–083, T102. Distinguish rollback, committed reply loss with and without replacement cookie, and ambiguous commit. |
| High · Owner crossover | Derive identity solely on the server. Deny unspecified actions. Check context before target scope and scope before conflicts. Scope the final write by ownership and parent. Leave unassigned rows invisible. Independently confirm recipient ID offline because email is unverified. | T032–036, T114–121. Compare unchanged records and activity across denial cases. |
| High · Stale views and disclosure | Prevent private SSR and caching. Redact logs, URLs, devtools, test artifacts and responses. Broadcast invalidation only. Mask immediately on invalidation, suspension or identity change. Measure the five-second visibility limit from the start of the last successful check, including slow responses. Drop old callbacks, purge prior private state and revalidate before restoration. Keep passwords outside query and mutation history. | T014, T068, T083, T103, T129. Include dropped notifications and failed revalidation. |

## Expiry and access loss

The [product decision](spec.md#assumptions) accepts permanent loss of anonymous
access after 365 idle days. The long lifetime and lack of an anonymous absolute
cap also leave a copied bearer credential usable while qualifying activity
continues. Clearing local data does not revoke a copy. Explain both risks and
encourage early linking. Keep inaccessible records private. Never recover access
by project URL or user ID. Recognizable registered expiry requires a choice.
Reject at equality using server time after lock acquisition and again at the
guarded write. Renew only successful foreground work in the same transaction.
Test anonymous 365-day, registered 30-day idle and 90-day absolute cutoffs to
the millisecond, including contention, polling and errors (T010, T104).

## Password and admission dependencies

- Use exact well-formed Unicode input and fresh salted Argon2id with at least
  [19 MiB, two passes and one lane](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#argon2id).
  Bound concurrency and request size. Keep hash work outside transactions.
  Unknown addresses require equal-cost dummy verification and the same generic
  response as incorrect passwords. Link collisions intentionally reveal address
  availability. Retain the attempt limits and avoid excess disclosure.
- The proposed language-common 4.2.0 derivative provides a limited initial
  screen. The setup count reports only 41 of 49,233 entries reach the minimum
  length. Supplement with reviewed common long patterns and service-specific
  values. Check the [entire candidate](https://pages.nist.gov/800-63-4/sp800-63b.html#passwordver)
  locally at link only. Pin provenance, license and checksum, and fail closed
  for missing or corrupt data. Verify a blocked eligible value and sign-in after
  an update (T003, T065, T069, T080).
- A stable, random 32-byte per-instance key in [macOS Keychain](https://support.apple.com/guide/security/keychain-data-protection-secb0694df1a/web)
  is suitable for the local proposal. Restrict access and keep the key out of
  CLI arguments, logs, source, SQLite and browser code. Use HMAC-SHA-256 with
  separate budget domains. Fail closed on key unavailability. Random test keys
  belong only to disposable instances and must survive simulated restarts of
  the same fixture. Serialize prune, count and admission before costly work.
  Test all four windows, shared loopback contention and non-extension of denied
  attempts (T011, T030, T095). Shared IP limits can affect unrelated profiles.

Reopen this review if the trust boundary, storage provider, session pattern or
recovery policy changes. Keep merge blocked pending the planned tests and audit.
