# Phase 0 · Authentication decisions

The [spec](spec.md) fixes product policy. These choices resolve library fit, storage, concurrency and browser behavior for planning. Review gates are listed in [plan.md](plan.md).

## Authentication and credential handling

**Decision.** Follow [Lucia’s current guidance](https://lucia-auth.com/) and [session reference](https://raw.githubusercontent.com/lucia-auth/lucia/refs/heads/main/code/auth_session.ts). The maintainer deprecated the npm package in March 2025. Use the documented ID plus random secret pattern in server/auth with Prisma and SQLite. Pin the reviewed reference revision and check licensing before adapting code. The application owns ongoing maintenance. Keep the existing JSON handlers and inject credential verification directly.

**Rationale.** ADR 0002 requires digest-only storage and transactionally coupled session replacement. Override the sample’s ten-day sliding expiry with the approved anonymous and registered limits and foreground-only renewal. Use [node-argon2](https://github.com/ranisalt/node-argon2) with fresh random salts, encoded Argon2id parameters, at least 19 MiB, two passes and one lane per [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Benchmark bounded concurrent hashes under Node/Vite and built Bun/Nitro before adoption. Verify against a dummy hash of equal cost on an unknown address. Keep expensive work outside locks. Use a versioned offline digest index of common and compromised values (review provenance, license, checksum and update procedure before bundling). Fail closed for linking if unavailable. Never send candidate passwords to a network service.

**Alternatives.** The deprecated Lucia package would introduce an unsupported dependency. A separate authentication framework would duplicate the chosen session lifecycle. Stateless tokens complicate immediate revocation.

## Session integration and browser races

**Decision.** Keep session persistence in a small reviewed Prisma repository. Use platform Web Crypto random bytes and SHA-256 digests, a maintained cookie serializer/parser and [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Use exact origin validation and a required [custom CSRF header](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html), with no cross-origin grants. Use [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) to serialize browser identity changes and re-read the cookie-backed state inside the lock.

**Rationale.** Link, rotation and revocation must commit with the application transaction. Generic session middleware may renew on background reads or set a stale cookie after rotation. Before writing custom session code, obtain Principle VI security review covering fixation, replay, token leakage, expiry, lost responses, concurrent cookie updates, CSRF and transaction ordering. Test failures on both sides of commit. A lost successful response cannot roll back a committed change. Revalidate before retrying and allow registered sign-in to recover.

**Alternatives.** JWTs require separate immediate revocation state. [Better Auth defaults](https://better-auth.com/docs/concepts/session-management) do not establish digest-only storage plus activity-specific renewal in the same Prisma transaction. BroadcastChannel alone cannot serialize simultaneous first visits.

## Persistence, authorization and rollout

**Decision.** Keep [ADR 0001](../../docs/adr/0001-architecture.md) and [ADR 0002](../../docs/adr/0002-authentication.md). Extend the existing SQLite migration history in place. Use Prisma’s libSQL adapter, conditional writes and short transactions. Exercise contention on separate connections to one temporary file. Keep clocks injectable for deterministic boundary tests.

**Rationale.** A single transaction can prove current access, guard a revision and renew activity. Membership stores the workspace name key beside its owner so unassigned duplicates can survive migration. Database-backed attempts survive restarts and coordinate profiles.

**Alternatives.** A split store introduces cross-database failure windows. A second Project.ownerId can diverge from membership. Many-to-many membership adds prohibited collaboration. In-memory counters reset on restart and fixed windows permit bursts across boundaries.

## Principle VI review · 2026-12-16

The [independent Codex review](security-review.md) permits local development subject to its controls and tests. Product approval of the 365-day loss risk is recorded in [assumptions](spec.md#assumptions). This review does not authorize deployment.

Reference checked at [Lucia e1ef2bc](https://github.com/lucia-auth/lucia/blob/e1ef2bc66a070f61813ed03d25c1ba8061c4d9f0/code/auth_session.ts). The file explicitly uses [Zero-Clause BSD](https://github.com/lucia-auth/lucia/blob/e1ef2bc66a070f61813ed03d25c1ba8061c4d9f0/code/LICENSE), copyright 2026 pilcrowonpaper. The separate repository license applies outside that code directory. Follow the ID and secret design, replace sliding verification with the [model deadlines](data-model.md), and handle browser rotation, revocation and request policy per the [contract](contracts/http.md). Test same-host cross-port reads and writes, including Vite middleware. Assume all services receiving cookies on this host are trusted. Use separate browser profiles for disposable instances.
