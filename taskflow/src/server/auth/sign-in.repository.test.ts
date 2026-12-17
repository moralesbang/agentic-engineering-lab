import { test, expect } from "vitest"
import {
  connection,
  seedAccount,
  withDatabase,
  rejectInsert,
  snapshot,
} from "../db/fixtures.test-utils"
import { issueSession } from "./session.repository.server"
import { switchOwner } from "./sign-in.repository.server"
test("saved work, rotation and partial failure after verification", async () => {
  await withDatabase({
    run: async ({ db, path }) => {
      const client = connection({ path })
      try {
        const userId = seedAccount({ db })
        const account = seedAccount({
          db,
          registration: {
            emailKey: "owner@example.test",
            passwordHash: "unused",
          },
        })
        const row = await client.session.create({
          data: issueSession({ userId, registered: false }).row,
        })
        const change = (confirmLoss: boolean) =>
          switchOwner({ client, row, userId: account, confirmLoss })
        await client.project.create({
          data: { name: "a", membership: { create: { userId, nameKey: "a" } } },
        })
        const before = snapshot({ db })
        await expect(change(false)).rejects.toMatchObject({ status: 409 })
        const restore = rejectInsert({ db, table: "Session" })
        await expect(change(true)).rejects.toBeDefined()
        restore()
        expect(snapshot({ db })).toEqual(before)
        await change(true)
        await expect(change(true)).rejects.toMatchObject({ status: 409 })
      } finally {
        await client.$disconnect()
      }
    },
  })
})
