import { expect } from "@playwright/test"
import { test, credentials } from "./auth.fixture"
for (const action of ["bootstrap", "link", "sign-in"])
  test("AC-24 deliberate retry " + action, async ({ page }) => {
    let calls = 0
    await page.route("**/api/auth/" + action, async (route) => {
      calls++
      if (calls === 1)
        await route.fulfill({
          status: 429,
          headers: { "Retry-After": "2" },
          json: { code: "rate_limited", error: "Please wait." },
        })
      else await route.continue()
    })
    await page.goto("/")
    if (action !== "bootstrap") {
      await page
        .getByRole("button", {
          name: action === "link" ? "Link account" : "Sign in",
        })
        .click()
      const data = credentials()
      await page.getByLabel("Email").fill(data.email)
      await page.getByLabel("Password", { exact: true }).fill(data.password)
      await page.getByLabel("Password", { exact: true }).press("Enter")
    }
    const notice = page.getByRole("alert").filter({ hasText: /second/i })
    await expect(notice).toBeVisible({ timeout: 1500 })
    const retry =
      action === "bootstrap"
        ? page.getByRole("button", { name: /retry/i })
        : page.getByRole("dialog").locator('[type="submit"]')
    await expect(retry).toBeDisabled()
    await expect(retry).toBeEnabled()
    expect(calls).toBe(1)
    await retry.click()
    await expect.poll(() => calls).toBe(2)
  })
