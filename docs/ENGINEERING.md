# Engineering workflow

## First checkout

Use Git, Bun 1.4 and Node.js 24 LTS. Run `bun run setup` from the repository root.
It installs both sets of dependencies from frozen lockfiles, replaces the clone's
Git hooks path with `.githooks`, generates Prisma Client and applies migrations.
Check [database selection](SECURITY.md) before running setup against existing data.

Run the remaining commands from `taskflow/`. Follow [provisioning](../taskflow/README.md#run-locally) before setup on existing data. Start development with
`bun scripts/local-inputs.ts dev` and open [the workspace](http://127.0.0.1:3000).
Click the TanStack launcher in the bottom-right corner to open Query Devtools.
The Queries tab shows `["projects", userId, contextId]` in the workspace and
`["issues", userId, contextId, projectId]` after opening a project's Issues page. The launcher
is available only in development. [TanStack Query Devtools guide](https://tanstack.com/query/v5/docs/framework/react/devtools)

## Plan a change with Spec Kit

Open Codex from the repository root to use the Spec Kit skills in
`.agents/skills/`. Start with `$speckit-constitution` to capture the rules in
`AGENTS.md` and the engineering guides, then use `$speckit-specify` to describe
the change. Spec Kit keeps its workflow and templates under `.specify/`.
[Spec Kit guide for Codex](https://github.github.com/spec-kit/integrations/codex.html)

## Make a change

- Edit route files under `src/routes/`. Dev and build regenerate `src/routeTree.gen.ts`.
- For schema changes, update [schema.prisma](../taskflow/prisma/schema.prisma)
  and include the corresponding migration under `prisma/migrations/`.
  App-level `bun run setup` generates the client and applies pending migrations.
  It does not author new migrations.
- Leave `src/generated/`, the generated route tree and build outputs out of commits.
- Keep Vitest tests beside the code they exercise. Cover browser journeys in
  [e2e](../taskflow/e2e/). Follow the component checks below.

## Component checks

TaskFlow uses Oxfmt with an 80-column print width. Run `bun run format` to apply it.

[Oxlint](../taskflow/.oxlintrc.json) runs the React rules for multiple and nested
components plus [local rules](../taskflow/component-lint.mjs) on pages, feature components
and shared components. Tests and the page render helper skip component rules.
Keep one PascalCase component per file. Move helpers
to `*.utils.ts`, requests to `*.api.ts`, constants to `*.constants.ts` and type
definitions to `*.types.ts` or `*.contract.ts`. Use `*.props.ts` and
`*.labels.ts` for component props and labels. The local rules catch
module-level constants, lowercase helper functions, helper classes, type
declarations, inline object types and literal Tailwind `animate-spin` classes.
They cannot determine the purpose of every function, animation or string.

### Organize a view

- Keep multi-step handlers like [`handleSubmit`](../taskflow/src/features/projects/components/ProjectForm.tsx)
  in the component and define them as arrow functions.
- Follow [ProjectForm](../taskflow/src/features/projects/components/ProjectForm.tsx)
  for create forms. Use TanStack Form's `useForm` with empty-string defaults and
  bind inputs through `form.Field`. Keep the native form and delegate its submit
  event to `form.handleSubmit()` after checking whether a save is pending.
  Validate the trimmed name on submit and associate feedback with its input.
  Call `form.reset()` from the mutation's success callback so a failed request
  leaves the draft editable. Read pending state and server errors from the
  feature's mutation hook. [TanStack Form validation guide](https://tanstack.com/form/latest/docs/framework/react/guides/validation)
- Compose independent features in [pages](../taskflow/src/pages/).
  Inside each feature, keep props and labels beside the components.
  Put custom hooks in its `hooks/` directory and HTTP clients, models and
  settings at its root. Use hooks to access requests from views.
  Keep public JSON types in [contracts](../taskflow/src/contracts/).
- Put TanStack Query calls, retry policy and cache updates in feature hooks.
  [`useProjects()`](../taskflow/src/features/projects/hooks/useProjects.ts) needs no arguments.
  [`useCreateProject({ onCreate })`](../taskflow/src/features/projects/hooks/useCreateProject.ts)
  takes a typed options object with only the form's success callback.
  Pass the project input to `mutate`.
  Avoid exposing the entire TanStack options object to callers.
- Define keys in the [query key factory](../taskflow/src/queryKeys.ts).
  Use the same factory function for reads, cancellation, updates, invalidation
  and test fixtures. Include any filters or IDs that change the result in the key.
- Keep feature-specific helpers beside the view. Put general helpers in
  `src/shared/utils/`. Reuse [date and time formatters](../taskflow/src/shared/utils/date.utils.ts)
  for local display and [`range(count)`](../taskflow/src/shared/utils/range.utils.ts)
  for fixed slots such as skeleton rows. Use record IDs as keys for live data.

### Review behavior

- Delay the request in a browser test. Check that the busy region shows a
  [skeleton](../taskflow/src/shared/components/Skeleton.tsx), then resolves to content,
  an empty state or an error. Keep cached content during refresh. Disable
  pending actions without changing their labels.
- Imagine the screen translated into another language. Find controls by role
  within a stable region, field ID or test ID. Check accessible names with
  `toHaveAccessibleName(/\S/)` and assert navigation, state and persisted
  values. Avoid assertions on incidental copy, CSS classes and DOM order.
  A submitted project name and the specified sort order are behavior to test.

## Verify a change

Follow the [testing guide](TESTING.md) to choose coverage and reproduce defects
before fixing them.

Run `bun run ci` from the repository root or from `taskflow/`. The
[TaskFlow CI workflow](../.github/workflows/taskflow.yml) runs the same command
on pushes to `main` and pull requests targeting it. It installs the locked app
dependencies and Chromium on a fresh Linux runner.

| Command | Coverage |
| --- | --- |
| `bun run test` | Vitest unit and component tests |
| `bun run build` | Prisma generation, route generation and production build |
| `bun run check` | Type-aware Oxlint, Oxfmt and TypeScript. Warnings fail lint. |
| `bun run test:e2e` | Playwright smoke and acceptance tests with disposable SQLite |

Build before the first check on a fresh checkout. Install Chromium once with
`bunx playwright install chromium`. Run `bun run ci` for the full sequence
of build, check, unit tests and browser tests. [Playwright](../taskflow/playwright.config.ts)
needs ports 4173 and 4198 free. It runs setup against a temporary `smoke.db`
and launches the built server separately for adoption checks. The test server bypasses
Vite’s development command lock so the local workspace can stay open on port
3000. Rows persist within a run. Playwright removes the temporary directory on exit.
After changing server integration, verify the production build with a disposable
database as well. Bootstrap with the page request client and capture its current context before authenticated writes. Check that a POST to `/api/projects` returns 201, a duplicate
returns 409 and GET lists the saved project.

The [root README](../README.md) explains the Conventional Commits hook.
The [app scripts](../taskflow/package.json) define the exact checks.
