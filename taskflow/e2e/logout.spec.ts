import {
  test,
  bootstrap,
  check,
  link,
  session,
  project,
  credentials,
  projects,
} from "./auth.fixture"
import { expect } from "@playwright/test"
test("anonymous denial and failed logout preserve access", async ({
  request,
  db,
}) => {
  const a = await bootstrap(request)
  const logout = { path: "/api/auth/logout", data: {} }
  await check({ ...a, ...logout, status: 403 })
  const user = await link(a)
  db.exec(
    "CREATE TRIGGER deny_logout BEFORE UPDATE ON Session BEGIN SELECT RAISE(ABORT,'offline'); END",
  )
  try {
    await check({ ...user, ...logout, status: 503 })
  } finally {
    db.exec("DROP TRIGGER deny_logout")
  }
  expect(await session(request)).toEqual(
    user.state === "registered"
      ? expect.objectContaining({ contextId: user.contextId })
      : null,
  )
})
test("logout under exhaustion retains choice and sign-in", async ({
  page,
  profile,
  db,
}) => {
  const account = credentials()
  const user = await link(await bootstrap(page.request), account)
  await project(user)
  for (let i = 1; i < 20; i++) await bootstrap(await profile())
  await page.goto("/")
  await page.getByRole("button", { name: /log out/i }).click({ timeout: 2000 })
  await expect(page.getByRole("alert")).toContainText(/seconds/)
  await page.reload()
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible()
  await check({ api: page.request, path: projects, status: 401 })
  db.exec("DELETE FROM Attempt")
  await page.getByRole("button", { name: /start empty/i }).click()
  await expect(page.locator("#project-name")).toBeEnabled()
  expect((await session(page.request)).userId).not.toBe(user.userId)
})
