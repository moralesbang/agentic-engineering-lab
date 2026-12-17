import { expect, test, vi } from "vitest"
import {
  createIssueResponse,
  listIssuesResponse,
  updateIssueResponse,
} from "./issues.handlers"

const projectId = "project"
const issueId = "issue"
const saved = {
  projectId,
  id: issueId,
  title: "First",
  description: null,
  assignee: null,
  status: "todo" as const,
  createdAt: new Date(0),
  revision: 0,
}
function request(body: string, mediaType = "application/json") {
  return new Request("http://localhost", {
    method: "POST",
    headers: { "Content-Type": mediaType },
    body,
  })
}

test.each([
  "{",
  "null",
  "[]",
  "{}",
  `{"title":"a","userId":"foreign"}`,
  '{"title":" "}',
  '{"title":2}',
  '{"title":"a","status":"todo"}',
  '{"title":"a","description":[]}',
  '{"title":"a","assignee":false}',
])("rejects create body %s", async (body) => {
  const create = vi.fn<() => Promise<typeof saved>>(async () => saved)
  expect(
    (await createIssueResponse({ projectId, request: request(body), create }))
      .status,
  ).toBe(400)
  expect(create).not.toHaveBeenCalled()
})

test.each([
  "{",
  "null",
  "[]",
  { assignee: "a" },
  { revision: -1, assignee: null },
  { revision: 0.1, status: "done" },
  { revision: "0", status: "todo" },
  { revision: 0 },
  { revision: 0, title: "edit" },
  { revision: 0, status: "invalid" },
  { revision: 0, status: null },
  { revision: 0, assignee: 2 },
  { revision: 0, status: "todo", assignee: null },
])("rejects patch body %j", async (body) => {
  const update = vi.fn<() => Promise<typeof saved>>(async () => saved)
  expect(
    (
      await updateIssueResponse({
        projectId,
        issueId,
        request: request(
          typeof body === "string" ? body : JSON.stringify(body),
        ),
        update,
      })
    ).status,
  ).toBe(400)
  expect(update).not.toHaveBeenCalled()
})

test("normalizes text and serializes the saved issue", async () => {
  const create = vi.fn<() => Promise<typeof saved>>(async () => saved)
  const response = await createIssueResponse({
    projectId,
    request: request(
      JSON.stringify({ title: " First ", description: " ", assignee: " Ada " }),
    ),
    create,
  })
  expect(create).toHaveBeenCalledWith({
    projectId,
    input: { title: "First", description: null, assignee: "Ada" },
  })
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual({
    ...saved,
    createdAt: saved.createdAt.toISOString(),
  })
  const update = vi.fn<() => Promise<typeof saved>>(async () => saved)
  for (const [raw, normalized] of [
    [" Ada ", "Ada"],
    [" ", null],
    [null, null],
  ]) {
    const patch = await updateIssueResponse({
      projectId,
      issueId,
      request: request(JSON.stringify({ revision: 0, assignee: raw })),
      update,
    })
    expect(update).toHaveBeenLastCalledWith({
      projectId,
      issueId,
      input: { revision: 0, assignee: normalized },
    })
    expect(patch.status).toBe(200)
  }
})

test("maps repository outcomes and media types to HTTP responses", async () => {
  const create = (fn: () => Promise<typeof saved | null>, mediaType?: string) =>
    createIssueResponse({
      projectId,
      create: fn,
      request: request('{"title":"First"}', mediaType),
    })
  const patch = (
    fn: () => Promise<typeof saved | null | "conflict">,
    mediaType?: string,
  ) =>
    updateIssueResponse({
      projectId,
      issueId,
      update: fn,
      request: request('{"revision":0,"status":"done"}', mediaType),
    })
  const fail = async () => {
    throw new Error("private database path")
  }
  for (const [response, status] of [
    [await listIssuesResponse({ projectId, list: async () => [] }), 200],
    [await listIssuesResponse({ projectId, list: async () => null }), 404],
    [await create(async () => null), 404],
    [await patch(async () => null), 404],
    [await patch(async () => "conflict"), 409],
    [await create(fail, "text/plain"), 415],
    [await patch(fail, "text/plain"), 415],
    [await listIssuesResponse({ projectId, list: fail }), 503],
    [await create(fail), 503],
    [await patch(fail), 503],
  ] as const) {
    expect(response.status).toBe(status)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.text()).not.toContain("private database path")
  }
})
