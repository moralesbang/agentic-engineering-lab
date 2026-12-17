import type { Session } from "../../generated/prisma/client"
import { database } from "../db/client.server"
import { write } from "../db/transaction.server"
import { active } from "./activity.server"
import { mint } from "./session.repository.server"
import { matches } from "./password.server"
import { view } from "./session.handlers"
import { failure } from "./errors.server"

export function switchOwner({
  client,
  row,
  userId,
  confirmLoss,
}: {
  client?: ReturnType<typeof database>
  row?: Session
  userId: string
  confirmLoss: boolean
}) {
  return write({
    client,
    operation: async (tx) => {
      if (row) {
        const current = await tx.session.findUnique({ where: { id: row.id } })
        const now = new Date()
        if (
          !current ||
          current.contextId !== row.contextId ||
          !active({ row: current, now }) ||
          current.absoluteExpiresAt
        )
          throw failure("context_changed")
        if (
          !confirmLoss &&
          (await tx.projectMembership.count({
            where: { userId: current.userId },
          }))
        )
          throw failure("loss_confirmation_required")
        await tx.session.update({
          where: { id: current.id, revokedAt: null },
          data: { revokedAt: now, endReason: "switched" },
        })
      }
      const next = await mint({ tx, userId, registered: true })
      return {
        body: await view({ tx, row: next.row }),
        cookie: next.cookie,
        previous: row?.contextId,
      }
    },
  })
}
export async function authenticate({
  emailKey,
  password,
  row,
  confirmLoss,
}: {
  emailKey: string
  password: string
  row?: Session
  confirmLoss: boolean
}) {
  const user = await database().user.findUnique({ where: { emailKey } })
  const ok = await matches({ password, passwordHash: user?.passwordHash })
  if (!ok || !user) throw failure("invalid_credentials")
  return switchOwner({ row, userId: user.id, confirmLoss })
}
