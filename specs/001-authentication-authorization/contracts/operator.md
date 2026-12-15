# Local operator interface

Planned Bun scripts run from taskflow/ with a protected local database selection and local file permissions and the application stopped. Never expose these operations over HTTP.

| Command | Result |
| --- | --- |
| `bun run assign:legacy -- --user-id "$RECIPIENT" --check` | Report total unassigned and every normalized name collision within the set and against the registered recipient. |
| `bun run assign:legacy -- --user-id "$RECIPIENT" --apply` | Serialize against assignment and project creation, recheck recipient in the SQLite write transaction, recompute the entire preflight inside one transaction, insert all memberships or none. |

Require exactly one mode. No project selector. For assignment, reject unknown or anonymous recipients. Recompute keys from every display name including old null-key rows. Show conflicting project IDs only to the local operator. Return zero for success including an empty assignment and nonzero for invalid invocation, conflicts or failure. Print counts and sanitized diagnostics, never credentials or connection details. Verify unchanged project and issue rows after success and failure.
