import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  link,
  project,
  credentials,
  session,
} from "./auth.fixture"
test("AC-27 cancel retains work, explicit switch clears it", async ({
  page,
  profile,
}) => {
  const account = credentials()
  const target = await link(await bootstrap(await profile()), account)
  const existing = await project(target)
  const a = await bootstrap(page.request),
    p = await project(a)
  await page.goto("/")
  await page.locator("#project-name").fill("private draft")
  const open = () =>
    page
      .getByRole("button", { name: /sign in/i })
      .first()
      .click({ timeout: 2000 })
  await open()
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(page.getByText(p.name)).toBeVisible()
  await expect(page.locator("#project-name")).toHaveValue("private draft")
  await open()
  await page.getByRole("button", { name: /lose access/i }).click()
  await page.getByLabel("Email").fill(account.email)
  await page.getByLabel("Password", { exact: true }).fill(account.password)
  await page.getByLabel("Password", { exact: true }).press("Enter")
  await expect(page.getByText(existing.name)).toBeVisible()
  await expect(page.getByText(p.name)).toHaveCount(0)
  await expect(page.locator("#project-name")).toHaveValue("")
  expect((await session(page.request)).userId).toBe(target.userId)
})
test("a just-committed project requires a warning before sign-in", async ({
  page,
}) => {
  await page.goto("/")
  await page.locator("#project-name").fill("Saved")
  await page.locator("#project-name").press("Enter")
  await expect(page.getByText("Saved", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("button", { name: /lose access/i })).toBeVisible({
    timeout: 1000,
  })
})
