import { expect, test, vi } from "vitest"
import {
  createProjectResponse,
  listProjectsResponse,
} from "./projects.handlers"

function post(body: string, type = "application/json") {
  return new Request("http://localhost/api/projects", {
    method: "POST",
    headers: { "Content-Type": type },
    body,
  })
}

const project = {
  id: "a",
  name: "Lab",
  description: null,
  createdAt: new Date(0),
}

test.each([
  "{",
  "null",
  "{}",
  `{"name":"Lab","ownerId":"other"}`,
  '{"name":"  "}',
  '{"name":2}',
  '{"name":"Lab","description":[]}',
])("rejects invalid input %s before writing", async (body) => {
  const save = vi.fn<() => Promise<null>>()
  expect((await createProjectResponse(post(body), save)).status).toBe(400)
  expect(save).not.toHaveBeenCalled()
})

test("requires JSON content type", async () => {
  expect(
    (
      await createProjectResponse(
        post('{"name":"Lab"}', "text/plain"),
        vi.fn<() => Promise<null>>(),
      )
    ).status,
  ).toBe(415)
})

test("trims names and treats an empty description as absent", async () => {
  const save = vi.fn<() => Promise<typeof project>>(async () => project)
  const response = await createProjectResponse(
    post('{"name":" Lab ","description":"  "}'),
    save,
  )
  expect(save).toHaveBeenCalledWith("Lab", null)
  expect(response.status).toBe(201)
  expect(response.headers.get("cache-control")).toBe("no-store")
  expect(await response.json()).toEqual({
    ...project,
    createdAt: project.createdAt.toISOString(),
  })
})

test("keeps database details private on reads and writes", async () => {
  const fail = async () => {
    throw new Error("private path")
  }
  for (const response of [
    await listProjectsResponse(fail),
    await createProjectResponse(post('{"name":"Lab"}'), fail),
  ]) {
    expect(response.status).toBe(503)
    expect(response.headers.get("cache-control")).toBe("no-store")
    expect(await response.text()).not.toContain("private path")
  }
})
