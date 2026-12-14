# Product scope

The lab uses real software projects to practice engineering with Codex.
[TaskFlow](../taskflow/README.md) is the working application. It gives one person
a local workspace for tracking projects and issues. You can create projects and check database connectivity.

## What a user can do today

1. Open `/` without signing in. Projects appear newest first. **No projects yet**
   appears after a successful empty response. If loading fails, select **Try again**.
2. Enter a unique **Project name** and optionally a description. Select **Create project**.
   A successful save clears the form and updates the list. A failed save keeps both
   fields available for correction. Names ignore case and surrounding whitespace.
3. Check the connection in the header. Use **Check database** to retry or follow
   **Application health** to `/health` for details.
4. See whether the API responded and whether SQLite was readable. Use **Check now**
   after fixing a problem to confirm recovery without reloading the page.

The [browser tests](../taskflow/e2e/smoke.spec.ts) exercise this journey.
The [domain guide](DOMAIN.md) explains how to interpret a failed check.

## Planned scope

The [lab overview](../README.md) describes project and issue management,
status transitions, filtering, authentication and permissions. Project editing and deletion remain planned. Issue workflows
and user roles remain undefined.

DevFactory is a separate planned project for turning approved engineering issues
into verified pull requests with human oversight. There is no DevFactory
implementation in this repository yet.
