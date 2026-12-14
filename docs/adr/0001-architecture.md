# ADR 0001 — Run TaskFlow as a local modular monolith

**Status** — Accepted. This record documents the architecture already in use.

## Context

TaskFlow serves one local user. A developer needs to run the application,
exercise a real HTTP endpoint and verify database access without provisioning
external services or credentials.

## Decision

Serve React pages and HTTP routes from one TanStack Start application.
Keep browser queries, shared types and server-side persistence in separate
modules. Use Prisma with the libSQL adapter against a local SQLite file.
Build with Vite and Nitro and run the production output with Bun.

## Trade-offs

A separate API service would allow independent deployment but add another
process to start and configure. A hosted database would support shared access
but introduce network and credential requirements. Neither capability is
needed for the current [product scope](../PRODUCT.md).

With one application, UI and API changes ship together. A file per environment
lets browser tests exercise migrations without touching the default database.
The operator must keep the database path consistent across setup and runtime.

## When to revisit

Reassess this decision if TaskFlow needs independent API deployments, multiple
hosts sharing data or concurrent writers beyond what the local file can support.
Review [access controls](../SECURITY.md) before exposing the app to other users.
