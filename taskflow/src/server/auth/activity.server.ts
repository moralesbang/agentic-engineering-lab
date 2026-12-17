import type { Session } from "../../generated/prisma/client"
import type { Tx } from "../db/transaction.server"
type Lifetime = Pick<
  Session,
  "lastActivityAt" | "absoluteExpiresAt" | "revokedAt"
>
export const day = 86400000
export function deadline({ row }: { row: Lifetime }) {
  return Math.min(
    row.lastActivityAt.getTime() + (row.absoluteExpiresAt ? 30 : 365) * day,
    row.absoluteExpiresAt?.getTime() ?? Infinity,
  )
}
export function active({ row, now }: { row: Lifetime; now: Date }) {
  return row.revokedAt === null && now.getTime() < deadline({ row })
}
export async function guard({
  tx,
  row,
  context,
  renew,
  now = new Date(),
}: {
  tx: Tx
  row: Session
  context: string
  renew: boolean
  now?: Date
}) {
  if (context !== row.contextId || !active({ row, now })) return false
  const where = {
    id: row.id,
    userId: row.userId,
    contextId: context,
    revokedAt: null,
    lastActivityAt: row.lastActivityAt,
    absoluteExpiresAt: row.absoluteExpiresAt,
  }
  if (!renew) return (await tx.session.count({ where })) === 1
  return (
    (await tx.session.updateMany({ where, data: { lastActivityAt: now } }))
      .count === 1
  )
}
