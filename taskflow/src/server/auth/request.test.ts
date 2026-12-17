import { test, expect } from "vitest"
import { policy, foreground, peerAddress } from "./request.server"
const origin = "http://127.0.0.1:4173"
function request(headers: Record<string, string>, method = "POST") {
  return new Request(origin, {
    method,
    headers: {
      host: new URL(origin).host,
      origin,
      "sec-fetch-site": "same-origin",
      "x-taskflow-request": "1",
      "x-taskflow-activity": "user",
      "content-type": "application/json",
      "x-taskflow-context": "current",
      ...headers,
    },
  })
}
test.each([
  ["host", "localhost:4173", 403],
  ["origin", "", 403],
  ["origin", "http://127.0.0.1:3000", 403],
  ["sec-fetch-site", "cross-site", 403],
  ["x-taskflow-request", "", 403],
  ["content-type", "text/plain", 415],
  ["x-taskflow-context", "wrong", 409],
  ["x-taskflow-context", "", 409],
] as const)("reject %s %s", (key, value, status) => {
  expect(
    policy({ request: request({ [key]: value }), origin, context: "current" }),
  ).toBe(status)
})
test("foreground requires explicit same-origin browser metadata", () => {
  expect(foreground({ request: request({}, "GET") })).toBe(true)
  for (const field of [
    "x-taskflow-request",
    "x-taskflow-activity",
    "sec-fetch-site",
  ])
    expect(foreground({ request: request({ [field]: "" }, "GET") })).toBe(false)
  expect(
    policy({
      request: request({ origin: "https://example.test" }, "GET"),
      origin,
    }),
  ).toBe(403)
})
test("trust only transport peer", () => {
  expect(
    peerAddress({
      peer: "127.0.0.1",
      request: request({ "x-forwarded-for": "192.0.2.1" }),
    }),
  ).toBe("127.0.0.1")
  expect(() => peerAddress({ peer: undefined })).toThrow(
    "Loopback peer required",
  )
})
