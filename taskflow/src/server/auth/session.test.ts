import { test, expect } from "vitest"
import { issueSession, resolveSession } from "./session.repository.server"
import { createHash } from "node:crypto"
const now = new Date()
const create = (origin = "http://127.0.0.1:4173") =>
  issueSession({ origin, userId: "test", registered: false, now })
test.each(["http://127.0.0.1:4173", "https://example.test"])(
  "SEC-03 persistent host cookie %s",
  (origin) => {
    const { cookie, row } = create(origin)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/Path=\//)
    expect(cookie).toMatch(/SameSite=Lax/i)
    expect(cookie).toContain("Max-Age=34128000")
    expect(cookie.includes("Secure")).toBe(origin.startsWith("https"))
    expect(cookie).not.toMatch(/Domain=/i)
    const secret = cookie.split(";")[0]!.split(".").at(-1)!
    expect(Buffer.from(secret, "base64url")).toHaveLength(32)
    expect(
      createHash("sha256")
        .update(Buffer.from(secret, "base64url"))
        .digest()
        .equals(row.credentialDigest),
    ).toBe(true)
    expect(JSON.stringify(row).includes(secret)).toBe(false)
    expect(create().row.contextId).not.toBe(row.contextId)
  },
)
test("SEC-02 reject duplicates, bad secrets, replay and two active cookies, accept a successor despite late renewal", async () => {
  const a = create(),
    b = create(),
    old = a.cookie.split(";")[0]!,
    next = b.cookie.split(";")[0]!
  const resolve = (cookie: string) =>
    resolveSession({
      origin: "http://127.0.0.1:4173",
      cookie,
      now,
      find: async (id: string) => [a.row, b.row].find((row) => row.id === id),
    })
  expect((await resolve(old)).state).toBe("active")
  for (const header of [
    old + "; " + old,
    old + "; " + next,
    old + "A",
    old.slice(0, -4) + "abcd",
    create("http://127.0.0.1:3000").cookie,
  ])
    expect((await resolve(header)).state).not.toBe("active")
  a.row.revokedAt = now
  a.row.endReason = "linked"
  expect((await resolve(old)).state).toBe("linked")
  expect((await resolve(old + "; " + next)).row?.contextId).toBe(
    b.row.contextId,
  )
})
