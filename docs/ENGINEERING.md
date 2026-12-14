# Engineering workflow

## First checkout

Use Git, Bun 1.4 and Node.js 24 LTS. Run `bun run setup` from the repository root.
It installs both sets of dependencies from frozen lockfiles, replaces the clone's
Git hooks path with `.githooks`, generates Prisma Client and applies migrations.
Check [database selection](SECURITY.md) before running setup against existing data.

Run the remaining commands from `taskflow/`. Start development with
`bun run dev` and open [the workspace](http://127.0.0.1:3000).

## Make a change

- Edit route files under `src/routes/`. Dev and build regenerate `src/routeTree.gen.ts`.
- For schema changes, update [schema.prisma](../taskflow/prisma/schema.prisma)
  and include the corresponding migration under `prisma/migrations/`.
  App-level `bun run setup` generates the client and applies pending migrations.
  It does not author new migrations.
- Leave `src/generated/`, the generated route tree and build outputs out of commits.
- Keep Vitest tests beside the code they exercise. Cover browser journeys in
  [e2e](../taskflow/e2e/). Use accessible names and roles for UI assertions.

## Verify a change

| Command | Coverage |
| --- | --- |
| `bun run test` | Vitest unit and component tests |
| `bun run build` | Prisma generation, route generation and production build |
| `bun run check` | Type-aware Oxlint, Oxfmt and TypeScript. Warnings fail lint. |
| `bun run test:e2e` | Playwright smoke tests with a dedicated server and SQLite file |

Build before the first check on a fresh checkout. Install Chromium once with
`bunx playwright install chromium`. Run `bun run ci` for the full sequence
of build, check, unit tests and browser tests. [Playwright](../taskflow/playwright.config.ts)
needs port 4173 free and runs setup against `smoke.db`.

The [root README](../README.md) explains the Conventional Commits hook.
The [app scripts](../taskflow/package.json) define the exact checks.
