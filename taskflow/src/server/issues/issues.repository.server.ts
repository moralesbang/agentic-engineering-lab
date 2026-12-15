import type {
  CreateIssue,
  UpdateIssue,
  IssueStatus,
} from "../../contracts/issues.contract"
import { transitions } from "../../contracts/issues.contract"
import { Prisma } from "../../generated/prisma/client"
import { database } from "../db/client.server"

export async function listIssues({ projectId }: { projectId: string }) {
  const project = await database().project.findUnique({
    where: { id: projectId },
    select: { issues: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] } },
  })
  return project?.issues ?? null
}

export async function createIssue({
  projectId,
  input,
}: {
  projectId: string
  input: CreateIssue
}) {
  try {
    return await database().issue.create({ data: { projectId, ...input } })
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    )
      return null
    throw error
  }
}

export async function updateIssue({
  projectId,
  issueId,
  input,
}: {
  projectId: string
  issueId: string
  input: UpdateIssue
}) {
  const scope = { id: issueId, projectId }
  const issue = await database().issue.findFirst({
    where: scope,
    select: { revision: true, status: true },
  })
  if (!issue) return null
  const available: readonly IssueStatus[] = transitions[issue.status]
  if (
    input.revision !== issue.revision ||
    (input.status && !available.includes(input.status))
  )
    return "conflict"
  const { revision, ...change } = input
  const [saved] = await database().issue.updateManyAndReturn({
    where: { ...scope, revision },
    data: { ...change, revision: { increment: 1 } },
  })
  return saved ?? "conflict"
}
