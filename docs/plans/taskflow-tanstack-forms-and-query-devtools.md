# Migrate TaskFlow’s create forms and add Query Devtools

Implement the three changes below in order. Run app commands from `taskflow/`.
TanStack Form will own field values, client validation, and resets. The
existing TanStack Query hooks will own requests, pending state, server errors,
and cache updates. Preserve component props and API payloads.

## 1. Establish the pattern in ProjectForm

- Add `@tanstack/react-form` to the app with Bun and update its lockfile.
- In `src/features/projects/components/ProjectForm.tsx`, replace local field
  and validation state with `useForm`, empty-string defaults, and `form.Field`
  bindings. Keep the native form, labels, required input, and keyboard submission.
- Validate the trimmed project name on submit. Keep the inline error associated
  with the name input. Editing the name clears both the client validation error
  and any duplicate-name error from the server.
- Submit the trimmed name and current description through `useCreateProject`.
  Call `form.reset()` from its existing `onCreate` callback. Keep the draft on
  failure. Use mutation pending state to mark the form busy, disable controls,
  and guard submission.
- Run the project creation, duplicate-name, failed-save, and refresh scenarios
  in `e2e/smoke.spec.ts` before migrating the second form.

## 2. Apply the pattern to IssueForm

- In `src/features/issues/components/IssueForm.tsx`, bind title, description,
  and assignee using the same pattern and empty-string defaults. Subscribe to
  the title value to keep submit disabled for a blank or whitespace-only title.
  Guard the submit path against whitespace-only titles and pending saves.
- Pass the existing issue payload to `useSaveIssue({ projectId })`. Reset all
  three fields in the per-call success callback. Preserve the disabled fieldset
  during a save and the alert and editable draft after failure.
- Keep field definitions local to each feature. Document the pattern in
  [the engineering guide](../ENGINEERING.md) using ProjectForm as the example.
- Run the issue creation and draft-retention scenarios in `e2e/smoke.spec.ts`.

## 3. Add development-only Query Devtools

- Add `@tanstack/react-query-devtools` compatible with the app’s React Query v5.
  In `src/routes/__root.tsx`, mount `ReactQueryDevtools` beside the outlet,
  inside the existing `QueryClientProvider`. Gate it with `import.meta.env.DEV`
  and set `initialIsOpen={false}`.
- Document how to open the panel during local development. Verify it shows the
  project and issue queries when navigating between their pages. Verify the
  production build has no launcher.

## Final verification

- Review [the component checks](../ENGINEERING.md#component-checks). Verify
  accessible labels, keyboard submission, error associations, and pending
  controls. Add focused assertions where existing coverage misses whitespace
  submission, clearing a project-name error on edit, or success-only resets.
- Run `bun run ci` from `taskflow/` after integration. Record any checks that
  could not run in the implementation handoff.
