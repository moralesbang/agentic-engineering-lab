import { test as base, expect, type APIRequestContext } from "@playwright/test"
import { DatabaseSync } from "node:sqlite"
import { randomBytes } from "node:crypto"
import type { Project } from "../src/contracts/projects.contract"
import type { Issue } from "../src/contracts/issues.contract"

export const test = base.extend<{
  db: DatabaseSync
  profile: (source?: APIRequestContext) => Promise<APIRequestContext>
}>({
  db: [
    async ({ baseURL }, provide) => {
      expect(baseURL).toBe(origin)
      const db = new DatabaseSync(process.env.TASKFLOW_E2E_DB!, { open: true })
      try {
        if (
          db
            .prepare(
              "SELECT 1 FROM sqlite_master WHERE type='table' AND name='Attempt'",
            )
            .get()
        )
          db.exec("DELETE FROM Attempt")
        await provide(db)
      } finally {
        db.close()
      }
    },
    { auto: true },
  ],
  profile: async ({ playwright, baseURL }, provide) => {
    const contexts: APIRequestContext[] = []
    try {
      await provide(async (source) => {
        const context = await playwright.request.newContext({
          baseURL,
          storageState: await source?.storageState(),
        })
        contexts.push(context)
        return context
      })
    } finally {
      await Promise.all(contexts.map((context) => context.dispose()))
    }
  },
})
export const origin = "http://127.0.0.1:4173"
export const projects = "/api/projects"
export const issues = (id: string) => projects + "/" + id + "/issues"
export const credentials = () => ({
  email: "qa.test+" + crypto.randomUUID() + "@example.test",
  password: " " + randomBytes(20).toString("hex") + "😀 ",
})
export type Identity = {
  userId: string
  contextId: string
  state: "registered" | "anonymous"
  hasSavedWork: boolean
  expiresAt: string
  email?: string
}
export type Client = { api: APIRequestContext; contextId?: string }
type Options = Client & {
  path: string
  method?: string
  data?: unknown
  headers?: Record<string, string>
}
export function send({ api, path, contextId, method, data, headers }: Options) {
  return api.fetch(path, {
    method: method ?? (data === undefined ? "GET" : "POST"),
    data,
    maxRedirects: 0,
    headers: {
      Origin: origin,
      "Sec-Fetch-Site": "same-origin",
      "X-TaskFlow-Request": "1",
      ...(contextId ? { "X-TaskFlow-Context": contextId } : {}),
      ...headers,
    },
  })
}
export async function check<T = unknown>({
  status = 200,
  code,
  ...options
}: Options & { status?: number; code?: string }): Promise<T> {
  const result = await send(options)
  expect(result.status(), options.path + " expected " + status).toBe(status)
  expect(result.headers()["cache-control"]).toContain("no-store")
  if (status >= 400) expect(Boolean(result.headers()["set-cookie"])).toBe(false)
  if (status === 204) return undefined as T
  const body = await result.json()
  if (code) expect(body.code).toBe(code)
  return body
}
export const session = (api: APIRequestContext) =>
  check<Identity>({ api, path: "/api/auth/session" })
export async function bootstrap(api: APIRequestContext, explicit = false) {
  const view = await check<Identity>({
    api,
    path: "/api/auth/bootstrap",
    data: { explicit },
    status: 201,
  })
  expect(view).toMatchObject({
    state: "anonymous",
    hasSavedWork: false,
    userId: expect.stringMatching(/./),
    contextId: expect.stringMatching(/./),
  })
  expect(await session(api)).toEqual(view)
  return { api, ...view }
}
export async function link(client: Client, data = credentials()) {
  const view = await check<Identity>({
    ...client,
    path: "/api/auth/link",
    data,
  })
  expect(view).toMatchObject({
    state: "registered",
    email: data.email.trim().toLowerCase(),
  })
  expect(view.contextId).not.toBe(client.contextId)
  return { api: client.api, ...view }
}
export const project = (client: Client, name: string = crypto.randomUUID()) =>
  check<Project>({
    ...client,
    path: projects,
    data: { name, description: "private" },
    status: 201,
  })
export const issue = (
  client: Client,
  id: string,
  assignee: string | null = null,
) =>
  check<Issue>({
    ...client,
    path: issues(id),
    data: { title: crypto.randomUUID(), description: "private", assignee },
    status: 201,
  })
export function records(db: DatabaseSync) {
  return ["Project", "Issue", "ProjectMembership"].map((table) =>
    db.prepare("SELECT * FROM " + table + " ORDER BY 1").all(),
  )
}
export function legacy(db: DatabaseSync) {
  const id = crypto.randomUUID(),
    child = crypto.randomUUID()
  db.prepare("INSERT INTO Project(id,name) VALUES (?,?)").run(id, id)
  db.prepare("INSERT INTO Issue(id,projectId,title) VALUES (?,?,?)").run(
    child,
    id,
    child,
  )
  return { id, child }
}

// Seed only in the isolated browser database, before account routes exist.
export async function seeded({
  db,
  api,
  registered = false,
}: {
  db: DatabaseSync
  api: APIRequestContext
  registered?: boolean
}) {
  const { issueSession } =
    await import("../src/server/auth/session.repository.server")
  const { seedAccount } = await import("../src/server/db/fixtures.test-utils")
  const { parseSetCookie } = await import("cookie")
  const userId = seedAccount({
    db,
    registration: registered
      ? { emailKey: credentials().email, passwordHash: "unusable" }
      : undefined,
  })
  const { row, cookie } = issueSession({ origin, userId, registered })
  db.prepare(
    "INSERT INTO Session(id,userId,contextId,credentialDigest,createdAt,lastActivityAt,absoluteExpiresAt) VALUES (?,?,?,?,?,?,?)",
  ).run(
    row.id,
    userId,
    row.contextId,
    row.credentialDigest,
    row.createdAt.toISOString().replace("Z", "+00:00"),
    row.lastActivityAt.toISOString().replace("Z", "+00:00"),
    row.absoluteExpiresAt?.toISOString().replace("Z", "+00:00") ?? null,
  )
  const { name, value } = parseSetCookie(cookie)
  return {
    api,
    userId,
    contextId: row.contextId,
    headers: { Cookie: name + "=" + value },
  }
}
