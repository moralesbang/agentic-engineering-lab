import { expect, test } from "vitest"
import {
  withDatabase,
  connection,
  seedAccount,
  rejectInsert,
  snapshot,
} from "../db/fixtures.test-utils"
import { issueSession } from "./session.repository.server"
import { register } from "./link.repository.server"

for (const variant of ["same", "password", "email", "owner"])
  test("one committed registration " + variant, async () => {
    await withDatabase({
      run: async ({ db, path }) => {
        const left = connection({ path }),
          right = connection({ path })
        try {
          const initial = async () => {
            const { row } = issueSession({
              userId: seedAccount({ db }),
              registered: false,
            })
            return left.session.create({ data: row })
          }
          const a = await initial(),
            b = variant === "owner" ? await initial() : a
          const first = {
            client: left,
            row: a,
            emailKey: "example@example.test",
            passwordHash: "unused",
          }
          const before = snapshot({ db })
          const restore = rejectInsert({ db, table: "Session" })
          await expect(register(first)).rejects.toBeDefined()
          restore()
          expect(snapshot({ db })).toEqual(before)
          const outcomes = await Promise.allSettled([
            register(first),
            register({
              ...first,
              client: right,
              row: b,
              emailKey:
                variant === "email" ? "other@example.test" : first.emailKey,
              passwordHash: variant === "password" ? "different" : "unused",
            }),
          ])
          expect(outcomes.filter((r) => r.status === "fulfilled")).toHaveLength(
            1,
          )
          expect(
            await left.user.count({ where: { registeredAt: { not: null } } }),
          ).toBe(1)
          expect(
            await left.session.count({ where: { revokedAt: { not: null } } }),
          ).toBe(1)
        } finally {
          await left.$disconnect()
          await right.$disconnect()
        }
      },
    })
  })
