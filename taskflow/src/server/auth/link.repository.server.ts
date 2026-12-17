import type { Session } from "../../generated/prisma/client"
import type { database } from "../db/client.server"
import { write } from "../db/transaction.server"
import { failure } from "./errors.server"
import { active } from "./activity.server"
import { mint } from "./session.repository.server"
import { view } from "./session.handlers"

export function register({
  client,
  row,
  emailKey,
  passwordHash,
}: {
  client?: ReturnType<typeof database>
  row: Session
  emailKey: string
  passwordHash: string
}) {
  return write({
    client,
    operation: async (tx) => {
      const current = await tx.session.findUniqueOrThrow({
        where: { id: row.id },
      })
      if (current.endReason === "linked" || current.absoluteExpiresAt)
        throw failure("already_linked")
      const now = new Date()
      if (!active({ row: current, now }) || current.contextId !== row.contextId)
        throw failure("session_required")
      if (await tx.user.findUnique({ where: { emailKey } }))
        throw failure("email_taken")
      const updated = await tx.user.updateMany({
        where: { id: row.userId, registeredAt: null },
        data: { emailKey, passwordHash, registeredAt: now },
      })
      if (!updated.count) throw failure("already_linked")
      await tx.session.update({
        where: { id: row.id, revokedAt: null },
        data: { revokedAt: now, endReason: "linked" },
      })
      const replacement = await mint({
        tx,
        userId: row.userId,
        registered: true,
      })
      return {
        body: await view({ tx, row: replacement.row }),
        cookie: replacement.cookie,
        previous: row.contextId,
      }
    },
  })
}
