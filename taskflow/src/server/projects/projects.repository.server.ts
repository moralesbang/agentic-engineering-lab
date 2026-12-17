import type { Caller } from "../auth/authorize.server"
import { nameKeyFor } from "./name-key"

const projectFields = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
}
export function listProjects({ tx, userId }: Caller) {
  return tx.project.findMany({
    where: { membership: { userId } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: projectFields,
  })
}

export async function createProject({
  tx,
  userId,
  name,
  description,
}: Caller & { name: string; description: string | null }) {
  const nameKey = nameKeyFor({ name })
  // The caller holds SQLite write access. Only this owner's name collision is a duplicate.
  if (
    await tx.projectMembership.findUnique({
      where: { userId_nameKey: { userId, nameKey } },
    })
  )
    return null
  return tx.project.create({
    data: {
      name: name.trim(),
      description,
      membership: { create: { userId, nameKey } },
    },
    select: projectFields,
  })
}
