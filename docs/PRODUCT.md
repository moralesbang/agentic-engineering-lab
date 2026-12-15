# Product scope

The lab uses real software projects to practice engineering with Codex.
[TaskFlow](../taskflow/README.md) is the working application. It gives one person
a local workspace for tracking projects and issues and checking database connectivity.

## What a user can do today

1. Open `/` without signing in. Projects appear newest first. **No projects yet**
   appears after a successful empty response. If loading fails, select **Try again**.
2. Enter a unique **Project name** and optionally a description. Select **Create project**.
   A successful save clears the form and updates the list. A failed save keeps both
   fields available for correction. Names ignore case and surrounding whitespace.
3. Select a project name to open its issues. Create an issue with a title and optional description
   and assignee. Issues appear newest first. Save a new assignment or clear it at any time.
4. Start work on an issue, mark it complete, or reopen it. Reload to see the saved status
   and assignment. If another tab changed the issue, review its refreshed values and retry.
5. Return to the workspace to check the connection in the header. Use **Check database** to retry or follow
   **Application health** to `/health` for details.
6. See whether the API responded and whether SQLite was readable. Use **Check now**
   after fixing a problem to confirm recovery without reloading the page.

The [browser tests](../taskflow/e2e/smoke.spec.ts) exercise this journey.
The [domain guide](DOMAIN.md) explains how to interpret a failed check.

## Planned scope

Filtering, project editing and deletion, authentication, and permissions remain planned.
See the [lab overview](../README.md) for the broader scope.

DevFactory is a separate planned project for turning approved engineering issues
into verified pull requests with human oversight. There is no DevFactory
implementation in this repository yet.
