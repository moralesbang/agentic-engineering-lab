import { test, expect } from "vitest"
import { spawnSync } from "node:child_process"
import {
  withDatabase,
  seedAccount,
  snapshot,
} from "../src/server/db/fixtures.test-utils"

test("AC-33 strict local assignment, check, apply and empty rerun", async () => {
  await withDatabase({
    run: ({ path, db }) => {
      const userId = seedAccount({
        db,
        registration: {
          emailKey: "test@example.test",
          passwordHash: "unusable",
        },
      })
      const anonymous = seedAccount({ db })
      db.exec(
        "INSERT INTO Project(id,name) VALUES ('one','private title'),('two','other')",
      )
      const invoke = (...args: string[]) => {
        const result = spawnSync(
          "bun",
          ["run", "assign:legacy", "--", ...args],
          { env: { ...process.env, TASKFLOW_DB: path }, encoding: "utf8" },
        )
        const output = result.stdout + result.stderr
        expect(
          output.includes(path) ||
            output.includes(userId) ||
            output.includes("private title") ||
            output.includes("example.test"),
        ).toBe(false)
        return { status: result.status, output }
      }
      const target = ["--user-id", userId]
      const before = snapshot({ db })
      for (const args of [
        [],
        target,
        [...target, "--check", "--apply"],
        [...target, "--apply", "--project", "one"],
        ["--user-id", anonymous, "--apply"],
        ["--user-id", "missing", "--check"],
      ])
        expect(invoke(...args).status).toBe(1)
      expect(invoke(...target, "--check")).toMatchObject({
        status: 0,
        output: expect.stringContaining("2"),
      })
      expect(snapshot({ db })).toEqual(before)
      const applied = invoke(...target, "--apply")
      expect(snapshot({ db }).ProjectMembership).toHaveLength(2)
      expect(applied.status).toBe(0)
      expect(invoke(...target, "--apply")).toMatchObject({
        status: 0,
        output: expect.stringContaining("0"),
      })
    },
  })
})
