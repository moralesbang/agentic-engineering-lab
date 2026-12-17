import { expect } from "@playwright/test"
import { test, projects, legacy, origin } from "./auth.fixture"

for (const path of [
  "/",
  "/projects/unknown/issues",
  "/projects/unknown/issues/",
  projects,
  "/api/projects/missing/issues",
  "/api/health",
  "/api/auth/session",
  "/api/auth/link",
  "/api/auth/sign-in",
  "/api/auth/logout",
  "/api/auth/bootstrap",
]) {
  test("SEC-05/06 private response " + path, async ({ db, request }) => {
    const { id } = legacy(db)
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBeLessThan(500)
    expect(response.headers()["cache-control"]).toContain("no-store")
    const text = await response.text()
    expect(text.includes(id)).toBe(false)
    expect(text).not.toMatch(
      /SQLITE_|PrismaClient|credentialDigest|passwordHash|\.db\b/,
    )
  })
}
test("no origin grant on a different loopback port", async ({ request }) => {
  const response = await request.fetch(projects, {
    method: "OPTIONS",
    headers: {
      Origin: origin.replace("4173", "3001"),
      "Access-Control-Request-Method": "POST",
    },
  })
  expect(response.headers()["access-control-allow-origin"]).toBeUndefined()
})

import { bootstrap, credentials, link, send } from "./auth.fixture"
test("SEC-05 no raw credentials in script storage, URLs, public HTML or account errors", async ({
  page,
  db,
}) => {
  const secret = credentials()
  const a = await bootstrap(page.request)
  const owner = await link(a, secret)
  await page.goto("/")
  await expect(page.getByRole("button", { name: /log out/i })).toBeVisible()
  const cookies = await page.context().cookies()
  const browser = await page.evaluate(() =>
    JSON.stringify([
      localStorage,
      sessionStorage,
      document.cookie,
      location.href,
      document.documentElement.outerHTML,
    ]),
  )
  const html = await (await page.request.get("/")).text()
  const error = await send({ ...owner, path: "/api/auth/link", data: secret })
  const exposed = browser + html + (await error.text())
  expect(
    exposed.includes(secret.password) ||
      html.includes(secret.email) ||
      cookies.some((cookie) => exposed.includes(cookie.value)),
  ).toBe(false)
  const persisted = JSON.stringify(
    db.prepare("SELECT * FROM Session WHERE userId=?").all(owner.userId),
  )
  expect(cookies.some((cookie) => persisted.includes(cookie.value))).toBe(false)
})
test("session inspection fails closed on unavailable storage", async ({
  request,
  db,
}) => {
  await bootstrap(request)
  db.exec("ALTER TABLE Session RENAME TO Offline")
  try {
    const response = await request.get("/api/auth/session")
    expect(response.status()).toBe(503)
    expect((await response.json()).code).toBe("unavailable")
    expect(response.headers()["cache-control"]).toContain("no-store")
  } finally {
    db.exec("ALTER TABLE Offline RENAME TO Session")
  }
})
