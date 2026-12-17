import { test, expect } from "vitest"
import { randomBytes } from "node:crypto"
import { admit } from "./attempts.repository.server"
import { withDatabase, connection } from "../db/fixtures.test-utils"
for (const [action, limit, seconds] of [
  ["bootstrap", 20, 3600],
  ["link", 5, 900],
  ["sign-in", 10, 900],
  ["shared", 60, 900],
] as const) {
  test("AC-23 AC-24 " + action, async () => {
    await withDatabase({
      run: async ({ path, clock }) => {
        const key = randomBytes(32)
        let index = 0
        const attempt = async () => {
          const client = connection({ path })
          try {
            return await admit({
              client,
              now: clock.now,
              key,
              action: action === "shared" ? "sign-in" : action,
              scope: action === "shared" ? String(index++) : "one",
              peer: "127.0.0.1",
            })
          } finally {
            await client.$disconnect()
          }
        }
        for (let i = 0; i < limit - 1; i++) expect(await attempt()).toBe(0)
        expect(
          (await Promise.all([attempt(), attempt()])).sort((a, b) => a - b),
        ).toEqual([0, seconds])
        clock.advance({ ms: seconds * 1000 - 1 })
        expect(await attempt()).toBe(1)
        clock.advance({ ms: 1 })
        expect(await attempt()).toBe(0)
      },
    })
  })
}
test("missing key and overlapping budgets never partially admit", async () => {
  await withDatabase({
    run: async ({ path, clock }) => {
      const client = connection({ path }),
        key = randomBytes(32)
      try {
        const base = {
          client,
          key,
          action: "link" as const,
          peer: "127.0.0.1",
          now: clock.now,
          scope: "a",
        }
        await expect(admit({ ...base, key: Buffer.alloc(0) })).rejects.toThrow(
          "Attempt key unavailable",
        )
        for (let i = 0; i < 55; i++)
          await admit({ ...base, action: "sign-in", scope: String(i) })
        clock.advance({ ms: 100001 })
        for (let i = 0; i < 5; i++) await admit(base)
        expect(await admit(base)).toBe(900)
        expect(await admit({ ...base, scope: "b" })).toBe(800)
        expect(await client.attempt.count()).toBe(120)
        expect(await admit({ ...base, peer: "127.0.0.2", scope: "b" })).toBe(0)
      } finally {
        await client.$disconnect()
      }
    },
  })
})
