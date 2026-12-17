import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../../generated/prisma/client"
import { pathToFileURL } from "node:url"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"

function controlledClock() {
  let instant = Date.UTC(2026, 0, 1)
  return {
    now: () => new Date(instant),
    advance: ({ ms }: { ms: number }) => {
      instant += ms
    },
  }
}

export function barrier() {
  const reached = Promise.withResolvers<void>()
  const resume = Promise.withResolvers<void>()
  return {
    reached: reached.promise,
    release: resume.resolve,
    pause: () => {
      reached.resolve()
      return resume.promise
    },
  }
}

type Fixture = {
  db: DatabaseSync
  peer: DatabaseSync
  path: string
  clock: ReturnType<typeof controlledClock>
}

export async function withDatabase({
  through,
  afterMigration,
  run,
}: {
  through?: string
  afterMigration?: (input: { db: DatabaseSync; name: string }) => void
  run: (input: Fixture) => void | Promise<void>
}) {
  const dir = mkdtempSync(join(tmpdir(), "taskflow-db-"))
  const path = join(dir, "fixture.db")
  try {
    using db = new DatabaseSync(path)
    const root = "prisma/migrations"
    const names = readdirSync(root)
      .filter((name) => /^\d+_/.test(name))
      .sort()
    if (through !== undefined && !names.includes(through))
      throw new Error("Unknown migration")
    for (const name of names) {
      db.exec(readFileSync(join(root, name, "migration.sql"), "utf8"))
      afterMigration?.({ db, name })
      if (name === through) break
    }
    using peer = new DatabaseSync(path)
    await run({ db, peer, path, clock: controlledClock() })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

export function seedAccount({
  db,
  registration,
  now = new Date(),
}: {
  db: DatabaseSync
  registration?: { emailKey: string; passwordHash: string }
  now?: Date
}) {
  const id = crypto.randomUUID()
  db.prepare(
    "INSERT INTO User(id,createdAt,emailKey,passwordHash,registeredAt) VALUES (?,?,?,?,?)",
  ).run(
    id,
    now.toISOString(),
    registration?.emailKey ?? null,
    registration?.passwordHash ?? null,
    registration ? now.toISOString() : null,
  )
  return id
}

type Table =
  | "User"
  | "Session"
  | "Attempt"
  | "Project"
  | "Issue"
  | "ProjectMembership"

export function snapshot({
  db,
  tables = [
    "User",
    "Session",
    "Attempt",
    "Project",
    "Issue",
    "ProjectMembership",
  ],
}: {
  db: DatabaseSync
  tables?: Table[]
}) {
  return Object.fromEntries(
    tables.map(
      (table) =>
        [
          table,
          db
            .prepare(
              "SELECT * FROM " +
                table +
                " ORDER BY " +
                (table === "ProjectMembership" ? "projectId" : "id"),
            )
            .all(),
        ] as const,
    ),
  )
}

export function rejectInsert({
  db,
  table,
}: {
  db: DatabaseSync
  table: Table
}) {
  db.exec(
    "CREATE TRIGGER fail_insert BEFORE INSERT ON " +
      table +
      " BEGIN SELECT RAISE(ABORT,'injected failure'); END",
  )
  return () => db.exec("DROP TRIGGER fail_insert")
}

export function connection({ path }: { path: string }) {
  return new PrismaClient({
    adapter: new PrismaLibSql({ url: pathToFileURL(path).href }),
  })
}
