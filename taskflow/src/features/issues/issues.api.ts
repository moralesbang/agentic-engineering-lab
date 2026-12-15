import type {
  Issue,
  CreateIssue,
  UpdateIssue,
} from "../../contracts/issues.contract"

export class IssueRequestError extends Error {
  constructor(readonly status: number) {
    super("Issue request failed.")
  }
}

function listUrl(projectId: string) {
  return `/api/projects/${encodeURIComponent(projectId)}/issues`
}

async function request<T>(url: string, options: RequestInit): Promise<T> {
  const response = await fetch(url, options)
  if (!response.ok) throw new IssueRequestError(response.status)
  return response.json() as Promise<T>
}

export function fetchIssues({
  projectId,
  signal,
}: {
  projectId: string
  signal: AbortSignal
}) {
  return request<Issue[]>(listUrl(projectId), { signal })
}

export type IssueWrite =
  | { input: CreateIssue; issueId?: never }
  | { input: UpdateIssue; issueId: string }

export function saveIssue({
  projectId,
  input,
  issueId,
}: IssueWrite & { projectId: string }) {
  const url = listUrl(projectId)
  return request<Issue>(
    issueId ? url + "/" + encodeURIComponent(issueId) : url,
    {
      method: issueId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  )
}
