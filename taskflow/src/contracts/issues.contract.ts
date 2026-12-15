export const transitions = {
  todo: ["in_progress"],
  in_progress: ["done", "todo"],
  done: ["in_progress"],
} as const

export type IssueStatus = keyof typeof transitions

export type CreateIssue = {
  title: string
  description?: string | null
  assignee?: string | null
}
export type UpdateIssue = { revision: number } & (
  | { assignee: string | null; status?: never }
  | { status: IssueStatus; assignee?: never }
)
export type Issue = {
  id: string
  projectId: string
  title: string
  description: string | null
  assignee: string | null
  status: IssueStatus
  createdAt: string
  revision: number
}
