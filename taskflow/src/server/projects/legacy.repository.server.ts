import { database } from "../db/client.server"
import { write, type Tx } from "../db/transaction.server"
import { nameKeyFor } from "./name-key"

async function preflight({ tx, userId }: { tx: Tx; userId: string }) {
  const recipient = await tx.user.findUnique({
    where: { id: userId },
    select: { registeredAt: true },
  })
  if (!recipient?.registeredAt) throw new Error("Registered recipient required")
  const projects = await tx.project.findMany({
    where: { OR: [{ membership: null }, { membership: { userId } }] },
    select: { id: true, name: true, membership: { select: { userId: true } } },
    orderBy: { id: "asc" },
  })
  const groups = new Map<string, string[]>()
  const rows = []
  for (const { id, name, membership } of projects) {
    const nameKey = nameKeyFor({ name })
    const ids = groups.get(nameKey) ?? []
    ids.push(id)
    groups.set(nameKey, ids)
    if (!membership) rows.push({ projectId: id, userId, nameKey })
  }
  const conflicts = Array.from(groups.values())
    .filter((ids) => ids.length > 1)
    .flat()
    .sort()
  return { rows, conflicts }
}
export function assign({
  client = database(),
  userId,
  apply,
}: {
  client?: ReturnType<typeof database>
  userId: string
  apply: boolean
}) {
  const operation = async (tx: Tx) => {
    const { rows, conflicts } = await preflight({ tx, userId })
    if (apply && !conflicts.length && rows.length)
      await tx.projectMembership.createMany({ data: rows })
    return { count: rows.length, conflicts }
  }
  return apply ? write({ client, operation }) : client.$transaction(operation)
}
