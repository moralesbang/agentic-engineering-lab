# Agentic Engineering Lab

A workspace for learning Codex.

## Project A — TaskFlow

A production-style issue and project management application, inspired by a simplified Linear.
Features include projects, issues, user authentication, status transitions, filtering, permissions, an API and automated tests.

## Project B — DevFactory

Your own Codex-powered software engineering platform that can transform an approved engineering issue into an independently verified pull request.
Features include task intake, agent execution, isolated workspaces, automated validation, review, execution logs and human approval.

## First-time setup

Before upgrading, stop the server and [back up existing work](docs/SECURITY.md#upgrade-and-recovery). Migration 0004 leaves existing projects unassigned.

With Git, Bun 1.4 and Node.js 24 LTS installed, run this from the repository root.

```sh
bun run setup
```

Setup installs root and TaskFlow dependencies from their lockfiles, sets this
clone's Git hooks directory to `.githooks` (replacing any previous hooks path),
generates Prisma Client and applies pending migrations to `taskflow/taskflow.db`
unless `TASKFLOW_DB` selects another file. Follow [TaskFlow local authentication setup](taskflow/README.md#run-locally) to provision the encrypted key and password index before starting. Browser tests provision disposable equivalents.

## Commit messages

The commit-msg hook checks messages with
Commitlint, including generated merge and revert messages. Use a header like
`feat(taskflow): add issue filters` or `docs: explain local setup`.
For help drafting a message in Codex, ask `$conventional-commits` to review
the staged changes.

For a merge commit, supply a conventional message, for example
`git merge --no-ff feature/filters -m "feat(taskflow): merge issue filters"`.
If the hook rejects Git's generated message after a clean merge, check
`git status` and finish the pending merge with
`git commit -m "feat(taskflow): merge issue filters"`.
