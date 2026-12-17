# Offline authentication inputs

## Blocklist v1

The source is [@zxcvbn-ts/language-common 4.2.0](https://registry.npmjs.org/@zxcvbn-ts/language-common/-/language-common-4.2.0.tgz). The package is MIT. Its NOTICE.md and THIRD_PARTY_LICENSES.md identify the password data as derived from Mark Burnett’s ten million password release, dedicated to the public domain by the author. Retain the notice with any redistribution. Use only src/passwords.json. Do not add the raw package to the app, repository or public assets.

On 2026-12-16 the archive matched npm's SHA-512 (base64) `LPcIu73i+ZV2fYPRDAd/JfaBblFUMVXSjupxkr0NU04wViVkYuzZ6ncw6pDgUdm7MMM5llMMzkbzhKrwXgv1tg==`. Only 41 of 49,233 entries reach 15 code points. Following [review](security-review.md), supplement this limited corpus with repeated common patterns. It cannot detect every compromised password.

1. Verify the archive before processing it. Parse the JSON array as UTF-8 without executing package code. For each length from 15 through 128 append the prefix of that length from each infinitely repeated pattern in the following JSON array.
   `["0","1","a","1234567890","123456789","password","Password","taskflow","TaskFlow"," "]`
2. Hash each exact UTF-8 value with SHA-256. Deduplicate the lowercase hexadecimal strings, sort by ASCII and terminate every row with LF. The verified result has 50,372 rows and SHA-256 `6d645ad185cb3d51ae2811e393d31babf9268af5d24670c7ea06ad7ac8dbcdc1`.
3. Install only the digest file outside the working tree. Set TASKFLOW_BLOCKLIST to its absolute path and pin TASKFLOW_BLOCKLIST_SHA256 independently in operator configuration. Fail closed on link for missing, corrupt or empty lists. Never send a candidate to a service or use this index for sign-in.
4. For updates review source, license and coverage again, reproduce both checksums, bump the version and test linking and existing sign-ins. Stop the server before replacing file and pin together. Keep the prior verified pair for rollback.

## Attempt key

For local macOS operation provision a unique 32-byte random key per installation in the encrypted login Keychain under service TaskFlow.Attempts and the installation identifier. Restrict access to the operator. A trusted launcher reads it through the Keychain API and passes base64 in TASKFLOW_ATTEMPT_KEY only to the server process. Never persist it in dotenv, SQLite, command arguments or CI artifacts. Reject unavailable or malformed keys before admission. Use the same key across restarts. For planned rotation pause admissions for the longest window (one hour) before swapping keys. A missing key must never trigger automatic replacement.

## Disposable equivalents

Playwright generates a temporary one-entry digest index and independent checksum per invocation. Its [Vite preload](../../taskflow/e2e/provision.mjs) creates a random process-only key after checking the smoke database selection. No Keychain item is read. Use an injected fixed random key in memory across simulated restarts in unit tests. Use a generated value with a known digest in blocklist tests. Never reuse these inputs for real data.
