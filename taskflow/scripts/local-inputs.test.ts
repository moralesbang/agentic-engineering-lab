import { test, expect } from "vitest"
import { spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { withDatabase } from "../src/server/db/fixtures.test-utils"
test("local launcher rejects unverified blocklist archives without provisioning a key", async () => {
  await withDatabase({
    run: ({ path }) => {
      const result = spawnSync(
        "bun",
        ["scripts/local-inputs.ts", "index", path, path + ".list"],
        { encoding: "utf8" },
      )
      expect(result.status).toBe(1)
      expect(result.stderr.trim()).toBe("Unable to prepare offline index.")
      expect(existsSync(path + ".list")).toBe(false)
    },
  })
})
