import { write } from "../db/transaction.server"
import { failure } from "./errors.server"
import { inspect } from "./session.repository.server"

export function revoke({
  request,
  contextId,
}: {
  request: Request
  contextId: string
}) {
  return write({
    operation: async (tx) => {
      const current = await inspect({ tx, request })
      if (current.state !== "active") throw failure("session_required")
      if (!current.row.absoluteExpiresAt) throw failure("forbidden")
      await tx.session.update({
        where: { id: current.row.id, contextId, revokedAt: null },
        data: { revokedAt: new Date(), endReason: "logout" },
      })
    },
  })
}
