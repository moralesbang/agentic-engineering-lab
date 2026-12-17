import { test, expect } from "vitest"
import { deadline, active } from "./activity.server"
const day = 86400000
for (const [name, last, cap, end] of [
  ["anonymous", 0, null, 365],
  ["registered", 0, 90, 30],
  ["absolute", 80, 90, 90],
] as const) {
  test("AC-30 " + name, () => {
    const row = {
      lastActivityAt: new Date(last * day),
      absoluteExpiresAt: cap ? new Date(cap * day) : null,
      revokedAt: null,
    }
    expect(active({ row, now: new Date(end * day - 1) })).toBe(true)
    expect(active({ row, now: new Date(end * day) })).toBe(false)
    expect(deadline({ row })).toBe(end * day)
  })
}
import {
  withDatabase,
  connection,
  seedAccount,
} from "../db/fixtures.test-utils"
import { write } from "../db/transaction.server"
import { guard } from "./activity.server"
import { issueSession } from "./session.repository.server"
test("AC-30 foreground only, rollback, stale context and expiry behind a writer", async () => {
  await withDatabase({
    run: async ({ db, path, clock }) => {
      const client = connection({ path })
      try {
        const { row } = issueSession({
          userId: seedAccount({ db }),
          registered: false,
          now: clock.now(),
        })
        await client.session.create({ data: row })
        const read = () =>
          client.session.findUniqueOrThrow({ where: { id: row.id } })
        const attempt = (
          renew: boolean,
          context = row.contextId,
          fail = false,
        ) =>
          write({
            client,
            operation: async (tx) => {
              const ok = await guard({
                tx,
                row,
                context,
                renew,
                now: clock.now(),
              })
              if (fail) throw new Error("abort")
              return ok
            },
          })
        clock.advance({ ms: 1 })
        expect(await attempt(false)).toBe(true)
        expect(await attempt(true, "wrong")).toBe(false)
        await expect(attempt(true, row.contextId, true)).rejects.toThrow(
          "abort",
        )
        expect(await read()).toEqual(row)
        expect(await attempt(true)).toBe(true)
        const saved = await read()
        expect(saved.lastActivityAt).toEqual(clock.now())
        Object.assign(row, saved)
        const pending = attempt(true)
        clock.advance({ ms: 365 * day })
        expect(await pending).toBe(false)
        expect(await read()).toEqual(saved)
      } finally {
        await client.$disconnect()
      }
    },
  })
})
