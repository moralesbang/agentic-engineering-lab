import { expect } from "@playwright/test"
import { test, bootstrap, project, credentials, session } from "./auth.fixture"

for (const width of [390, 1280])
  test("link from issue page " + width, async ({ page }) => {
    const owner = await bootstrap(page.request),
      p = await project(owner)
    await page.setViewportSize({ width, height: 850 })
    await page.goto("/projects/" + p.id + "/issues")
    const control = page.getByRole("button", { name: /link account/i })
    await expect(control).toHaveAccessibleName(/./)
    await control.press("Enter")
    const dialog = page.getByRole("dialog")
    const account = credentials()
    await dialog.getByLabel("Email").fill(account.email)
    const password = dialog.getByLabel("Password", { exact: true })
    await expect(password).toHaveAttribute("autocomplete", "new-password")
    await password.fill(account.password)
    await password.press("Enter")
    await expect(dialog).toBeHidden()
    expect(await session(page.request)).toMatchObject({
      userId: owner.userId,
      state: "registered",
    })
  })
test("invalid link fields have associated errors and focus", async ({
  page,
}) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Link account" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("button", { name: "Link account" }).click()
  const email = dialog.getByLabel("Email")
  await expect(email).toHaveAttribute("aria-invalid", "true")
  await expect(email).toHaveAccessibleDescription(/./)
  await expect(email).toBeFocused({ timeout: 1000 })
  await expect(
    dialog.getByLabel("Password", { exact: true }),
  ).toHaveAccessibleDescription(/./)
})
