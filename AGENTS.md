# Repository guide for Codex

This lab contains the [TaskFlow app](taskflow/) and [learning notes](docs/learning/).
Run app commands from `taskflow/` unless a command explicitly targets the repository root.

Read the guides relevant to the task.

- [Product](docs/PRODUCT.md) distinguishes working features from future plans.
- [Architecture](docs/ARCHITECTURE.md) maps routes, UI, server code and persistence.
- [Engineering](docs/ENGINEERING.md) covers setup, generated files and verification.
- [Security](docs/SECURITY.md) covers network exposure, local data and error handling.
- [Domain](docs/DOMAIN.md) defines project fields and health states.
- [ADR 0001](docs/adr/0001-architecture.md) explains the local modular monolith.

Check the relevant code and tests before relying on a guide. Update affected guides
when behavior or workflows change. Record a decision that replaces an existing ADR
in a new numbered file under `docs/adr/` and link the two records.

## TaskFlow components

- Put one React component in each `src/components/*.tsx` file. Keep helpers,
  constants and types (including props) in separate `.ts` modules. Keep render
  state, derived values and event handlers local to their component.
- Show skeletons shaped like the pending content. Mark the region busy and
  hide decorative placeholders from assistive technology. Keep existing content
  visible during refresh. Avoid loading messages and spinners.
- Write UI tests that survive copy edits. Prefer roles, stable IDs and observable
  state. Check that controls have accessible names. Assert exact text only for
  data under test or when wording is an explicit requirement.
- For UI changes, review the [component checks](docs/ENGINEERING.md#component-checks)
  and run `bun run ci` from `taskflow/`. Report any checks that could not run.
