# Product scope

The lab uses real software projects to practice engineering with Codex.
[TaskFlow](../taskflow/README.md) is the working application. It gives one person
a local workspace for tracking projects and issues. The current version focuses
on verifying that the workspace can reach its database.

## What a user can do today

1. Open `/` without signing in. The Projects page always shows **No projects yet**.
   It does not query the project list, so this message says nothing about the row count.
2. Check the connection in the header. Use **Check database** to retry or follow
   **Application health** to `/health` for details.
3. See whether the API responded and whether SQLite was readable. Use **Check now**
   after fixing a problem to confirm recovery without reloading the page.

The [browser tests](../taskflow/e2e/smoke.spec.ts) exercise this journey.
The [domain guide](DOMAIN.md) explains how to interpret a failed check.

## Planned scope

The [lab overview](../README.md) describes project and issue management,
status transitions, filtering, authentication and permissions. TaskFlow has a
project table, but users cannot yet list, create or edit projects. Issue workflows
and user roles remain undefined.

DevFactory is a separate planned project for turning approved engineering issues
into verified pull requests with human oversight. There is no DevFactory
implementation in this repository yet.
