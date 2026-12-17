import {
  type CreateIssue,
  type UpdateIssue,
} from "../../contracts/issues.contract"
import type {
  createIssue,
  listIssues,
  updateIssue,
} from "./issues.repository.server"

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

async function respond(operation: () => Promise<unknown>, status: number) {
  try {
    const result = await operation()
    if (result === null)
      return json({ error: "Project or issue not found." }, 404)
    if (result === "conflict")
      return json({ error: "Review the current issue before retrying." }, 409)
    return json(result, status)
  } catch (error) {
    if (error instanceof Response) throw error
    return json({ error: "Issue data unavailable." }, 503)
  }
}

function optionalText(value: unknown) {
  return value == null || typeof value === "string"
}

type Body = Record<string, unknown>

function parseCreate(body: Body): CreateIssue | null {
  if (
    Object.keys(body).some(
      (key) => !["title", "description", "assignee"].includes(key),
    ) ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    !optionalText(body.description) ||
    !optionalText(body.assignee)
  )
    return null
  return {
    title: body.title.trim(),
    description: body.description?.trim() || null,
    assignee: body.assignee?.trim() || null,
  }
}

function parseUpdate(body: Body): UpdateIssue | null {
  const { revision, status, assignee } = body
  if (
    Object.keys(body).length !== 2 ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0
  )
    return null
  if ("assignee" in body && optionalText(assignee))
    return { revision, assignee: assignee?.trim() || null }
  if (status === "todo" || status === "in_progress" || status === "done")
    return { revision, status }
  return null
}

async function write<T>({
  request,
  parse,
  save,
  status,
}: {
  request: Request
  parse: (body: Body) => T | null
  save: (input: T) => Promise<unknown>
  status: number
}) {
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !==
    "application/json"
  )
    return json({ error: "Expected application/json." }, 415)
  const body: unknown = await request.json().catch(() => null)
  const input =
    body && typeof body === "object" && !Array.isArray(body)
      ? parse(body as Body)
      : null
  if (!input) return json({ error: "Invalid issue fields." }, 400)
  return respond(() => save(input), status)
}

export function listIssuesResponse({
  projectId,
  list,
}: {
  projectId: string
  list: (args: { projectId: string }) => ReturnType<typeof listIssues>
}) {
  return respond(() => list({ projectId }), 200)
}
export function createIssueResponse({
  projectId,
  request,
  create,
}: {
  projectId: string
  request: Request
  create: (args: {
    projectId: string
    input: CreateIssue
  }) => ReturnType<typeof createIssue>
}) {
  return write({
    request,
    parse: parseCreate,
    save: (input) => create({ projectId, input }),
    status: 201,
  })
}
export function updateIssueResponse({
  projectId,
  issueId,
  request,
  update,
}: {
  projectId: string
  issueId: string
  request: Request
  update: (args: {
    projectId: string
    issueId: string
    input: UpdateIssue
  }) => ReturnType<typeof updateIssue>
}) {
  return write({
    request,
    parse: parseUpdate,
    save: (input) => update({ projectId, issueId, input }),
    status: 200,
  })
}
