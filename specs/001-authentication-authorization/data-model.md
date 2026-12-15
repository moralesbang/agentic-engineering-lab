# Phase 1 · SQLite data model and migration

Follow [ADR 0002](../../docs/adr/0002-authentication.md) and the existing Prisma SQLite provider. Keep string IDs, millisecond UTC instants and restrictive foreign keys. Use deterministic binary equality for normalized keys. No separate workspace table, role or transfer operation.

| Relation | Stored fields and constraints |
| --- | --- |
| User | id PK, createdAt, nullable emailKey UNIQUE, passwordHash and registeredAt. CHECK all three null (anonymous) or all present (registered). One irreversible transition. |
| Session | id PK, userId FK, credentialDigest UNIQUE (32 bytes), contextId UNIQUE (public random generation), createdAt, lastActivityAt, absoluteExpiresAt nullable, revokedAt nullable, endReason nullable. Index userId and expiry. Null cap denotes anonymous issuance even after linking. |
| Project | Existing id PK, name, description nullable, createdAt. Remove globally unique nameKey. Preserve descending createdAt/id order. |
| ProjectMembership | projectId PK and FK to Project, userId FK to User, nameKey required, UNIQUE(userId, nameKey). One row per owned project, none for unassigned legacy projects. |
| Issue | Existing id PK, projectId FK, title, description and assignee nullable, status enum, createdAt, revision nonnegative integer default 0. Retain index on projectId, createdAt DESC, id DESC. |
| Attempt | id PK, budget, scopeDigest, occurredAt. Index (budget, scopeDigest, occurredAt). One row per applicable budget per admitted request. |

## Invariants and transactions

- Share a single HTML email grammar between form and handler. Trim, enforce one address up to 254 characters, lowercase and preserve dots and plus tags. Reject malformed Unicode. Count password Unicode code points, allow 15–128 inclusive and preserve exact bytes after UTF-8 encoding. No normalization or truncation. Check the offline blocklist only on link.
- Issue a Lucia-style cookie containing a random session ID and a fresh 256-bit random secret. Look up the ID, hash the secret with SHA-256 and compare fixed-size digests in constant time. Store only the digest alongside the ID. Never expose either part in JSON. Keep contextId independent. Check revocation and sample time after obtaining write access for mutations. Reject at or after last activity + 365 days for anonymous, or min(last activity + 30 days, issuance + 90 days) for registered. Days are fixed 24-hour periods. Recheck at the guarded write. Commit successful foreground activity with its operation. Roll back rejected operations without renewal.
- Link conditionally while still anonymous, set all credential fields, revoke the old session with reason linked and insert its registered replacement together. Distinguish the email unique violation from other database errors. Roll back all three changes on failure. Retain the old digest as a revoked record to recognize a competing link without granting access. Sign-in verifies first, then transactionally rechecks the initiating context and saved work, revokes that session if active and inserts a new one for the authenticated user. Logout commits revocation before any separate bootstrap. Never delete work on loss, expiry or switch.
- For creation insert project and membership in one transaction. Compute nameKey from the trimmed display name using NFC then lowercase in application code. Enforce uniqueness with the SQLite composite unique index. Map only that constraint failure to duplicate name. Keep names immutable in this release.
- Query through membership for every resource operation. Create issues from an authorized parent in the transaction. Update only when the membership, both IDs, stored status and expected revision still match. Increment once. On zero affected rows, recheck scope before classifying conflict. Preserve [domain rules](../../docs/DOMAIN.md).
- Admit attempts in a separate short transaction. Acquire SQLite write access before counting by pruning expired attempt rows as the first write. Use keyed digests of normalized scopes with a stable secret from an encrypted store. Use the actual loopback peer, ignoring forwarded headers. Count events in (now − window, now] after acquiring write access. If any budget is full, insert nothing and return the ceiling in seconds of the longest wait until capacity. Otherwise commit all events before password work, including failed credentials and duplicate claims. Prune elapsed events. Reuse of a session is free.

| Budget | Scope | Window | Allowed |
| --- | --- | --- | --- |
| New anonymous user | IP | 1 hour | 20 |
| Link | anonymous user | 15 minutes | 5 |
| Sign-in | normalized email including unknown | 15 minutes | 10 |
| Link and sign-in together | IP | 15 minutes | 60 |

## Migration and recovery

1. Keep TASKFLOW_DB, the existing migrations and PrismaLibSql. Stop application writes, take a consistent SQLite backup with the backup API and verify a restore on a disposable copy. Record counts and ordered field snapshots, including old null keys. Keep files and sidecars outside public assets and version control.
2. Append a reviewed Prisma migration creating the new tables, foreign keys, checks and indexes. Drop the global Project.nameKey unique index and remove the obsolete derived column. If a table rebuild is needed, preserve all Project fields except that derived key and verify Issue foreign keys still target Project. Do not backfill owners or create users. A fresh database runs the same history with no assignment step.
3. Rehearse on the copy before applying in maintenance mode. Verify SQLite integrity and foreign keys, IDs, timestamps, nulls, statuses, revisions, counts and relationships. Start only the protected build. Confirm that first visitors see no legacy records. Independently confirm the designated registered recipient because email is unverified. Follow the [operator contract](contracts/operator.md) with writes paused. Recompute every name key and abort the whole assignment on conflicts.
4. On migration failure, keep the service offline and restore the verified file with matching migration state before retrying. After new writes, preserve the latest file and reconcile changes before recovery. Never expose protected records through the previous unauthenticated build.

For concurrent writes use short transactions with conditional predicates. On SQLite busy or snapshot contention, roll back and retry the entire transaction with fresh reads and bounded backoff only when rollback is certain. Return 503 on exhaustion. Never replay an ambiguous commit. Test races with separate connections and verify the loser sees the committed state.
