import { test, expect } from "vitest"
import { createHash, randomBytes } from "node:crypto"
import { blocked } from "./blocklist.server"
test("missing or corrupt data cannot authorize linking", () => {
  const value = randomBytes(20).toString("hex")
  const sha = (input: string) =>
    createHash("sha256").update(input).digest("hex")
  const data = sha(value) + "\n"
  expect(() =>
    blocked({ password: value, data: "", checksum: sha("") }),
  ).toThrow(/unavailable/)
  expect(() =>
    blocked({ password: value, data, checksum: sha(value) }),
  ).toThrow(/unavailable/)
  expect(blocked({ password: value, data, checksum: sha(data) })).toBe(true)
  expect(blocked({ password: value + " ", data, checksum: sha(data) })).toBe(
    false,
  )
})
