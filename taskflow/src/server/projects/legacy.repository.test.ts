import { test, expect } from "vitest"
import {
  connection,
  seedAccount,
  snapshot,
  withDatabase,
} from "../db/fixtures.test-utils"
import { assign } from "./legacy.repository.server"

test("AC-33 changed preflight, both conflicts, rollback and concurrent apply", async () => {
  await withDatabase({
    afterMigration: ({ name, db }) => {
      if (name === "0003_issues")
        db.exec(
          "INSERT INTO Project(id,name) VALUES ('a','Á'),('b','Beta'); INSERT INTO Issue(id,projectId,title) VALUES ('i','a','old')",
        )
    },
    run: async ({ path, db }) => {
      const userId = seedAccount({
        db,
        registration: { emailKey: "user@example.test", passwordHash: "unused" },
      })
      const client = connection({ path }),
        other = connection({ path })
      try {
        const options = { client, userId, apply: true }
        expect((await assign({ ...options, apply: false })).conflicts).toEqual(
          [],
        )
        db.exec("INSERT INTO Project(id,name) VALUES ('c',' á '),('d','BETA')")
        db.prepare(
          "INSERT INTO ProjectMembership(projectId,userId,nameKey) VALUES ('d',?,'beta')",
        ).run(userId)
        const before = snapshot({ db })
        expect((await assign(options)).conflicts.sort()).toEqual([
          "a",
          "b",
          "c",
          "d",
        ])
        expect(snapshot({ db })).toEqual(before)
        db.exec(
          "DELETE FROM ProjectMembership;DELETE FROM Project WHERE id IN ('c','d');CREATE TRIGGER fail_second BEFORE INSERT ON ProjectMembership WHEN NEW.projectId='b' BEGIN SELECT RAISE(ABORT,'injected');END",
        )
        const clean = snapshot({ db })
        await expect(assign(options)).rejects.toBeDefined()
        expect(snapshot({ db })).toEqual(clean)
        db.exec("DROP TRIGGER fail_second")
        const results = await Promise.all([
          assign(options),
          assign({ ...options, client: other }),
        ])
        expect(
          results.map((result) => result.count).sort((a, b) => a - b),
        ).toEqual([0, 2])
        expect(snapshot({ db }).Issue).toEqual(clean.Issue)
        expect(snapshot({ db }).Project).toEqual(clean.Project)
      } finally {
        await client.$disconnect()
        await other.$disconnect()
      }
    },
  })
})
