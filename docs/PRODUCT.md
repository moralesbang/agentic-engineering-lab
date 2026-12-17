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

## Access and recovery

A first workspace visit creates an anonymous identity. Health checks do not. Tabs in the same profile share work. Clearing browser data or 365 days of inactivity can permanently end anonymous access. Stored records remain private. Link an account before leaving. Linking preserves every project and issue. Open tabs confirm registration once they verify the same workspace. Sign in with the exact password, including spaces. Email is unverified and password recovery is unavailable.

If anonymous work is saved, sign-in offers cancellation, linking or explicit loss of access. Switching never merges or deletes projects. Logging out ends only this browser session and starts a separate empty workspace when capacity allows. Recognized registered sessions expire after 30 idle days or 90 total days. Choose sign-in or an empty workspace. When an attempt limit applies, wait for the indicated time and retry deliberately.

If a workspace cannot verify its session, editing stays unavailable. Allow cookies and browser storage and select **Retry**. If a link request may have completed, try signing in before choosing an empty workspace.

All projects belong to one owner or remain hidden until [offline assignment](SECURITY.md#upgrade-and-recovery). The same name is available in other workspaces. Assignee labels grant no access.

## Planned scope

Filtering, project editing and deletion remain planned.
See the [lab overview](../README.md) for the broader scope.

DevFactory is a separate planned project for turning approved engineering issues
into verified pull requests with human oversight. There is no DevFactory
implementation in this repository yet.
