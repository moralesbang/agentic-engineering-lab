import { test, expect } from "vitest"
import { transaction } from "./transaction.server"
const busy = Object.assign(new Error("busy"), { code: "SQLITE_BUSY" })
test("retry with a fresh read on contention before opening", async () => {
  let attempts = 0
  const client = {
    $transaction: async (run: (n: number) => Promise<number>) => {
      if (++attempts === 1) throw busy
      return run(attempts)
    },
  }
  await expect(
    transaction({ client, operation: async (n: number) => n }),
  ).resolves.toBe(2)
})
test("never replay uncertain commit", async () => {
  let writes = 0
  const client = {
    $transaction: async (run: (arg: undefined) => Promise<void>) => {
      await run(undefined)
      throw busy
    },
  }
  await expect(
    transaction({
      client,
      operation: async () => {
        writes++
      },
    }),
  ).rejects.toThrow("busy")
  expect(writes).toBe(1)
})
test("bound exhaustion", async () => {
  let attempts = 0
  const client = {
    $transaction: async () => {
      attempts++
      throw busy
    },
  }
  await expect(
    transaction({ client, operation: async () => {} }),
  ).rejects.toMatchObject({ status: 503 })
  expect(attempts).toBe(4)
})
