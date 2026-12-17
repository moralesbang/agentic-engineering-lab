import { expect } from "@playwright/test"
import { test, credentials, bootstrap, session } from "./auth.fixture"

for (const persist of [true, false])
  test(
    "AC-15 lost link reply with replacement " + persist,
    async ({ page, profile }) => {
      const a = await bootstrap(page.request)
      const api = persist ? page.request : await profile(page.request)
      const account = credentials()
      let posts = 0
      await page.route("**/api/auth/link", async (route) => {
        posts++
        const result = await api.fetch(route.request())
        expect(result.status()).toBe(200)
        await route.abort()
      })
      await page.goto("/")
      await page
        .getByRole("button", { name: /link account/i })
        .click({ timeout: 3000 })
      await page.getByLabel("Email").fill(account.email)
      await page.getByLabel("Password", { exact: true }).fill(account.password)
      await page.getByLabel("Password", { exact: true }).press("Enter")
      if (persist) {
        await expect(
          page.getByRole("button", { name: /^account$/i }),
        ).toBeVisible()
        expect(await session(page.request)).toMatchObject({
          userId: a.userId,
          state: "registered",
        })
      } else {
        await expect(
          page.getByText(/registration may have completed/i),
        ).toBeVisible()
        await expect(page.locator("#project-name")).toHaveCount(0)
        await expect(
          page.getByRole("button", { name: /sign in/i }),
        ).toBeVisible()
      }
      expect(posts).toBe(1)
    },
  )
test("AC-31 linking in a sibling preserves drafts for review", async ({
  page,
}) => {
  await page.goto("/")
  const draft = page.locator("#project-name")
  await draft.fill("Keep draft")
  const sibling = await page.context().newPage()
  await sibling.goto("/")
  await sibling.getByRole("button", { name: "Link account" }).click()
  const account = credentials()
  await sibling.getByLabel("Email").fill(account.email)
  const input = sibling.getByLabel("Password", { exact: true })
  await input.fill(account.password)
  await input.press("Enter")
  await expect(sibling.getByRole("button", { name: "Log out" })).toBeVisible()
  await page.bringToFront()
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible()
  await expect(draft).toHaveValue("Keep draft")
  await expect(page.getByTestId("empty-projects")).toBeVisible()
})

test("AC-32 both submitting tabs report the completed registration", async ({
  page,
}) => {
  await bootstrap(page.request)
  const sibling = await page.context().newPage()
  const account = credentials()
  let submissions = 0
  const held = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.context().route("**/api/auth/link", async (route) => {
    submissions++
    held.resolve()
    await release.promise
    await route.continue()
  })
  for (const tab of [page, sibling]) {
    await tab.goto("/")
    await tab.getByRole("button", { name: /link account/i }).click()
    await tab.getByLabel("Email").fill(account.email)
    await tab.getByLabel("Password", { exact: true }).fill(account.password)
  }
  try {
    await page.getByLabel("Password", { exact: true }).press("Enter")
    await held.promise
    await sibling.getByLabel("Password", { exact: true }).press("Enter")
    await expect(
      sibling.getByRole("dialog").locator("button[type=submit]"),
    ).toBeDisabled()
  } finally {
    release.resolve()
  }
  for (const tab of [page, sibling]) {
    await tab.bringToFront()
    await expect(tab.getByRole("button", { name: /log out/i })).toBeVisible()
    await expect(tab.getByRole("main").getByRole("status")).toContainText(
      /registration complete/i,
    )
  }
  expect(submissions).toBe(1)
})
