import { expect, test } from "vitest"
import type { DatabaseSync } from "node:sqlite"
import { withDatabase, seedAccount } from "./fixtures.test-utils"

function retained(db: DatabaseSync) {
  return [
    db
      .prepare("SELECT id,name,description,createdAt FROM Project ORDER BY id")
      .all(),
    db.prepare("SELECT * FROM Issue ORDER BY id").all(),
  ]
}

for (const populated of [true, false]) {
  test(
    "FR-17 AC-33 " +
      (populated
        ? "upgrade leaves legacy records unassigned and intact"
        : "clean install has empty ownership"),
    async () => {
      let before: ReturnType<typeof retained> | undefined
      await withDatabase({
        afterMigration: ({ db, name }) => {
          if (name !== "0003_issues") return
          if (populated) {
            db.exec(`
 INSERT INTO Project(id,name,description) VALUES ('a','Árbol','original'),('b',' árbol ',NULL),('c','Árbol','copy');
 INSERT INTO Issue(id,projectId,title,description,assignee,status,revision) VALUES ('child','b','legacy','details','Sam','done',4);`)
          }
          expect(
            db
              .prepare(
                "SELECT count(*) AS n FROM Project WHERE nameKey IS NULL",
              )
              .get()?.n,
          ).toBe(populated ? 3 : 0)
          before = retained(db)
        },
        run: ({ db }) => {
          expect(retained(db)).toEqual(before)
          expect(
            db.prepare("PRAGMA integrity_check").get()?.integrity_check,
          ).toBe("ok")
          expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([])
          for (const table of [
            "ProjectMembership",
            "User",
            "Session",
            "Attempt",
          ]) {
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
          expect(
            db
              .prepare("PRAGMA table_info(Project)")
              .all()
              .map((row) => row.name),
          ).not.toContain("nameKey")
          expect(
            db.prepare("PRAGMA foreign_key_list(Issue)").get()?.table,
          ).toBe("Project")
          expect(
            db
              .prepare("PRAGMA index_list(Issue)")
              .all()
              .map((row) => row.name),
          ).toContain("Issue_projectId_createdAt_id_idx")
          const user = seedAccount({ db })
          expect(() =>
            db
              .prepare("UPDATE User SET emailKey='a@example.test' WHERE id=?")
              .run(user),
          ).toThrow(/CHECK/)
          const membership = db.prepare(
            "INSERT INTO ProjectMembership(projectId,userId,nameKey) VALUES (?,?,?)",
          )
          expect(() => membership.run("missing", user, "name")).toThrow(
            /FOREIGN KEY/,
          )
          db.exec(
            "INSERT INTO Project(id,name) VALUES ('one','Name'),('two','Name')",
          )
          membership.run("one", user, "name")
          expect(() => membership.run("two", user, "name")).toThrow(/UNIQUE/)
          const other = seedAccount({ db })
          expect(() => membership.run("one", other, "name")).toThrow(/UNIQUE/)
          membership.run("two", other, "name")
          expect(() =>
            db
              .prepare(
                "INSERT INTO Session(id,userId,contextId,credentialDigest,createdAt,lastActivityAt) VALUES ('x',?,'c',zeroblob(31),CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)",
              )
              .run(user),
          ).toThrow(/CHECK/)
        },
      })
    },
  )
}
