import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  project,
  issue,
  projects,
  issues,
  legacy,
  send,
  check,
  link,
  credentials,
  records,
  type Client,
} from "./auth.fixture"

for (const auth of ["missing", "unrecognized cookie"]) {
  for (const action of [
    "list projects",
    "create project",
    "list issues",
    "create issue",
    "edit issue",
  ]) {
    test(
      "FR-14 AC-26 SEC-07 " + auth + " session cannot " + action,
      async ({ request, db }) => {
        const { id, child } = legacy(db)
        const path = issues(id)
        const options = {
          "list projects": { path: projects },
          "create project": {
            path: projects,
            data: { name: crypto.randomUUID() },
          },
          "list issues": { path },
          "create issue": { path, data: { title: "unexpected" } },
          "edit issue": {
            path: path + "/" + child,
            method: "PATCH",
            data: { revision: 0, status: "in_progress" },
          },
        }[action]!
        const snapshot = () =>
          ["Project", "Issue"].map((table) =>
            db.prepare("SELECT * FROM " + table + " ORDER BY id").all(),
          )
        const before = snapshot()
        const response = await send({
          api: request,
          ...options,
          headers: auth !== "missing" ? { Cookie: "taskflow=invalid" } : {},
        })
        expect.soft(snapshot()).toEqual(before)
        expect(response.status()).toBe(401)
        expect((await response.json()).code).toBe("session_required")
        expect(response.headers()["cache-control"]).toContain("no-store")
        expect(Boolean(response.headers()["set-cookie"])).toBe(false)
      },
    )
  }
}
const missing = { error: "Project or issue not found." }
async function hidden(options: Parameters<typeof send>[0]) {
  expect(await check({ ...options, status: 404 })).toEqual(missing)
}
for (const state of ["anonymous", "registered"]) {
  test(
    "FR-14 FR-17 AC-25 AC-26 AC-33 " +
      state +
      " isolates projects, issues and assignee labels",
    async ({ request, profile, db }) => {
      const account = credentials()
      const owner = async (api: Client["api"], data = credentials()) => {
        const user = await bootstrap(api)
        return state === "registered" ? link(user, data) : user
      }
      const a = await owner(request),
        b = await owner(await profile(), account)
      const p = await project(a),
        q = await project(b)
      const i = await issue(a, p.id, account.email),
        j = await issue(b, q.id)
      for (const [actor, own, child, foreign] of [
        [a, p, i, q],
        [b, q, j, p],
      ] as const) {
        expect(await check({ ...actor, path: projects })).toEqual([own])
        expect(await check({ ...actor, path: issues(own.id) })).toEqual([child])
        await hidden({ ...actor, path: issues(foreign.id) })
      }
      const other = await project(b),
        old = legacy(db)
      const before = records(db)
      for (const id of [p.id, old.id, crypto.randomUUID()]) {
        await hidden({ ...b, path: issues(id) })
        await hidden({ ...b, path: issues(id), data: { title: "denied" } })
      }
      for (const [parent, child] of [
        [p.id, i.id],
        [q.id, i.id],
        [p.id, j.id],
        [other.id, j.id],
        [q.id, crypto.randomUUID()],
        [old.id, old.child],
        [crypto.randomUUID(), j.id],
      ] as const) {
        for (const data of [
          { revision: 0, assignee: "denied" },
          { revision: 99, status: "in_progress" },
          { revision: 0, status: "done" },
        ])
          await hidden({
            ...b,
            path: issues(parent) + "/" + child,
            method: "PATCH",
            data,
          })
      }
      for (const options of [
        { path: projects, data: { name: "override" } },
        { path: issues(q.id), data: { title: "override" } },
        {
          path: issues(q.id) + "/" + j.id,
          method: "PATCH",
          data: { revision: 0, assignee: null },
        },
      ]) {
        await check({
          ...b,
          ...options,
          data: { ...options.data, ownerId: a.userId },
          status: 400,
        })
      }
      expect(records(db)).toEqual(before)
      const patch = {
        ...b,
        path: issues(q.id) + "/" + j.id,
        method: "PATCH",
        data: { revision: 0, status: "in_progress" },
      }
      const race = await Promise.all([send(patch), send(patch)])
      expect(race.map((r) => r.status()).sort((x, y) => x - y)).toEqual([
        200, 409,
      ])
      expect(await check({ ...b, path: issues(q.id) })).toEqual([
        { ...j, status: "in_progress", revision: 1 },
      ])
    },
  )
}
test("FR-14 AC-28 normalized project uniqueness is atomic per owner", async ({
  request,
  profile,
}) => {
  const a = await bootstrap(request),
    b = await bootstrap(await profile())
  const name = "Árbol " + crypto.randomUUID()
  const variants = [name, " " + name.normalize("NFD").toUpperCase() + " "]
  const results = await Promise.all(
    variants.map((value) =>
      send({ ...a, path: projects, data: { name: value } }),
    ),
  )
  expect(results.map((r) => r.status()).sort((x, y) => x - y)).toEqual([
    201, 409,
  ])
  expect(await check({ ...a, path: projects })).toHaveLength(1)
  expect(await project(b, name)).toMatchObject({ name })
})
test("FR-14 AC-26 SEC-04 request checks precede context and scope", async ({
  request,
  db,
}) => {
  const a = await bootstrap(request),
    p = await project(a)
  const before = records(db)
  for (const id of [p.id, crypto.randomUUID()]) {
    const options = { api: request, path: issues(id), data: { title: "new" } }
    for (const headers of [
      { Origin: "https://example.test" },
      { "Sec-Fetch-Site": "cross-site" },
      { "X-TaskFlow-Request": "0" },
    ] as Record<string, string>[])
      await check({ ...options, headers, status: 403 })
    await check({
      ...options,
      headers: { "Content-Type": "text/plain" },
      status: 415,
    })
    await check({
      ...options,
      data: { title: "new", ownerId: a.userId },
      status: 400,
    })
    for (const contextId of [undefined, crypto.randomUUID()])
      await check({
        ...options,
        contextId,
        status: 409,
        code: "context_changed",
      })
  }
  expect(records(db)).toEqual(before)
})
