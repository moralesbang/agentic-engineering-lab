---
name: conventional-commits
description: Use when drafting or reviewing Git commit messages, creating commits, or amending commits in this repository.
---

# Conventional Commits

Inspect `git status --short` and `git diff --cached` before describing staged changes.
For an amendment, also inspect the existing commit. Keep unrelated work out
of the commit. For a message-only request, return the draft without committing.

Write `type(scope): description` or omit the scope for repository-wide changes.
Use a short imperative description without a trailing period. Keep the header
within 100 characters. Choose the type that describes the change's purpose.

- `feat(taskflow): add issue filters` for new behavior
- `fix(taskflow): preserve filters after reload` for a correction
- `docs: explain local setup` for documentation

Other supported types are build, chore, ci, perf, refactor, revert, style and test.
For breaking changes add `!` before the colon and explain migration steps in a
`BREAKING CHANGE:` footer separated by a blank line.

Follow the root commitlint.config.mjs even for merges and reverts.
If the hook rejects the message, correct the reported problem and retry
the requested commit without bypassing validation.
