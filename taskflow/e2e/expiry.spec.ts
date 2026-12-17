import { test, bootstrap, link, project, session } from "./auth.fixture"
import { expect } from "@playwright/test"
for (const registered of [false, true])
  test("AC-30 UI expiry " + registered, async ({ page, db }) => {
    const a = await bootstrap(page.request)
    const user = registered ? await link(a) : a
    const p = await project(user)
    await page.goto("/")
    await expect(page.getByText(p.name)).toBeVisible()
    db.prepare("UPDATE Session SET lastActivityAt=? WHERE contextId=?").run(
      new Date(Date.now() - 366 * 86400000).toISOString(),
      user.contextId,
    )
    await expect(page.getByText(p.name)).toBeHidden()
    if (registered) {
      await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible()
      await page
        .getByRole("button", { name: /start empty/i })
        .click({ timeout: 2000 })
    }
    await expect(page.locator("#project-name")).toBeEnabled()
    expect((await session(page.request)).userId).not.toBe(user.userId)
  })
