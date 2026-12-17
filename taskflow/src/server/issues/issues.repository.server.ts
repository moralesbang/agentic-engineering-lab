import type {
  CreateIssue,
  UpdateIssue,
  IssueStatus,
} from "../../contracts/issues.contract"
import { transitions } from "../../contracts/issues.contract"
import type { Caller } from "../auth/authorize.server"

export async function listIssues({
  tx,
  userId,
  projectId,
}: Caller & { projectId: string }) {
  const project = await tx.project.findFirst({
    where: { id: projectId, membership: { userId } },
    select: { issues: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] } },
  })
  return project?.issues ?? null
}
export async function createIssue({
  tx,
  userId,
  projectId,
  input,
}: Caller & { projectId: string; input: CreateIssue }) {
  if (!(await tx.projectMembership.findFirst({ where: { projectId, userId } })))
    return null
  return tx.issue.create({ data: { projectId, ...input } })
}
export async function updateIssue({
  tx,
  userId,
  projectId,
  issueId,
  input,
}: Caller & { projectId: string; issueId: string; input: UpdateIssue }) {
  const scope = { id: issueId, projectId, project: { membership: { userId } } }
  const issue = await tx.issue.findFirst({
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
  const [saved] = await tx.issue.updateManyAndReturn({
    where: { ...scope, revision, status: issue.status },
    data: { ...change, revision: { increment: 1 } },
  })
  if (saved) return saved
  return (await tx.issue.count({ where: scope })) ? "conflict" : null
}
