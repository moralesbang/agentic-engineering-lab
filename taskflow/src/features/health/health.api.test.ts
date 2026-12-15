import { afterEach, expect, test, vi } from "vitest"
import { runCheck } from "./health.api"

afterEach(() => {
  vi.unstubAllGlobals()
})

test.each([
  [200, { status: "ok", database: "connected" }, "healthy"],
  [503, { status: "unavailable", database: "unavailable" }, "database"],
  [500, { error: "Server error" }, "invalid"],
  [200, {}, "invalid"],
] as const)(
  "classifies HTTP %i with body %j as %s",
  async (status, body, expected) => {
    vi.stubGlobal("fetch", async () => Response.json(body, { status }))
    expect((await runCheck(new AbortController().signal)).state).toBe(expected)
  },
)

test("classifies failed requests as unreachable", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Connection refused")
  })
  expect((await runCheck(new AbortController().signal)).state).toBe(
    "unreachable",
  )
})
