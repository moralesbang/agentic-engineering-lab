import { expect, test } from "vitest"
import { healthResponse } from "./health.handlers"

test("reports a healthy database", async () => {
  const response = await healthResponse(async () => {})
  expect(response.status).toBe(200)
  expect(response.headers.get("cache-control")).toBe("no-store")
  expect(await response.json()).toEqual({ status: "ok", database: "connected" })
})

test("returns 503 without leaking database details", async () => {
  const response = await healthResponse(async () => {
    throw new Error("private database path")
  })
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({
    status: "unavailable",
    database: "unavailable",
  })
})
