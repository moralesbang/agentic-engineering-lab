import { expect, test } from "vitest"
import { DatabaseSync } from "node:sqlite"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

for (const populated of [true, false]) {
  test(
    "FR-17 AC-33 " +
      (populated
        ? "upgrade leaves legacy records unassigned and intact"
        : "clean install has empty ownership"),
    () => {
      const db = new DatabaseSync(":memory:")
      try {
        const root = "prisma/migrations"
        const snapshot = () => [
          db
            .prepare(
              "SELECT id,name,description,createdAt FROM Project ORDER BY id",
            )
            .all(),
          db.prepare("SELECT * FROM Issue ORDER BY id").all(),
        ]
        let before: ReturnType<typeof snapshot> | undefined
        for (const dir of readdirSync(root)
          .filter((name) => /^\d+_/.test(name))
          .sort()) {
          db.exec(readFileSync(join(root, dir, "migration.sql"), "utf8"))
          if (dir === "0003_issues") {
            if (populated)
              db.exec(`
 INSERT INTO Project(id,name,description) VALUES ('a','Árbol','original'),('b',' árbol ',NULL);
 INSERT INTO Issue(id,projectId,title,assignee,status,revision) VALUES ('child','b','legacy','Sam','done',4);`)
            before = snapshot()
          }
        }
        expect(snapshot()).toEqual(before)
        expect(
          db.prepare("PRAGMA integrity_check").get()?.integrity_check,
        ).toBe("ok")
        expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([])
        for (const table of ["ProjectMembership", "User", "Session"]) {
          expect(
            db
              .prepare(
                "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
              )
              .get(table)?.name,
          ).toBe(table)
          expect(
            db.prepare("SELECT count(*) AS n FROM " + table).get()?.n,
          ).toBe(0)
        }
      } finally {
        db.close()
      }
    },
  )
}
