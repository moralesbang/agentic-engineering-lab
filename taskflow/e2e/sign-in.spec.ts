import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  link,
  project,
  credentials,
  session,
} from "./auth.fixture"
test("AC-15b sign in after rotation lost the replacement cookie", async ({
  page,
  profile,
  db,
}) => {
  const a = await bootstrap(page.request),
    p = await project(a)
  const account = credentials()
  await link({ ...a, api: await profile(page.request) }, account)
  const count = () => db.prepare("SELECT count(*) AS n FROM User").get()?.n
  const before = count()
  await page.goto("/")
  await page.getByRole("button", { name: /sign in/i }).click()
  await page.getByLabel("Email").fill(account.email, { timeout: 2000 })
  await page.getByLabel("Password", { exact: true }).fill(account.password)
  await page.getByLabel("Password", { exact: true }).press("Enter")
  await expect(page.getByText(p.name)).toBeVisible()
  expect((await session(page.request)).userId).toBe(a.userId)
  expect(count()).toBe(before)
})
