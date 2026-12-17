import { expect } from "@playwright/test"
import { test, bootstrap, link, project } from "./auth.fixture"
for (const width of [390, 1280])
  test("AC-21 registered keyboard account " + width, async ({ page }) => {
    const user = await link(await bootstrap(page.request))
    const p = await project(user)
    await page.setViewportSize({ width, height: 850 })
    for (const path of ["/", "/projects/" + p.id + "/issues"]) {
      await page.goto(path)
      const button = page.getByRole("button", { name: "Account", exact: true })
      await expect(button.locator('svg[aria-hidden="true"]')).toHaveCount(1)
      await button.press("Enter")
      await expect(page.getByRole("dialog")).toContainText(user.email!)
      await expect(page.getByRole("dialog").getByRole("heading")).toBeFocused({
        timeout: 1000,
      })
      await page.keyboard.press("Escape")
      await expect(button).toBeFocused()
      await expect(page.getByRole("button", { name: /log out/i })).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    }
  })

for (const width of [390, 1280])
  test(
    "anonymous dialog focus and safe switch default " + width,
    async ({ page }) => {
      const p = await project(await bootstrap(page.request))
      await page.setViewportSize({ width, height: 850 })
      for (const path of ["/", "/projects/" + p.id + "/issues"]) {
        await page.goto(path)
        const opener = page.getByRole("button", { name: /link account/i })
        await opener.press("Enter")
        const dialog = page.getByRole("dialog")
        await expect(dialog.getByRole("heading")).toBeFocused({ timeout: 1000 })
        await page.keyboard.press("Tab")
        await expect(dialog.getByLabel("Email")).toBeFocused()
        await dialog.getByRole("button", { name: /sign in/i }).press("Enter")
        await expect(
          dialog.getByRole("button", { name: /cancel/i }),
        ).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(opener).toBeFocused()
      }
    },
  )
