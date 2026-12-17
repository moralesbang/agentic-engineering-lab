import { expect } from "@playwright/test"
import { test, bootstrap, project } from "./auth.fixture"
test("AC-20 suspension masks before restoration and failed validation", async ({
  page,
  db,
}) => {
  const a = await bootstrap(page.request),
    p = await project(a)
  await page.goto("/")
  await expect(page.getByText(p.name)).toBeVisible()
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  )
  await expect(page.getByText(p.name)).toBeHidden()
  db.prepare(
    "UPDATE Session SET revokedAt=?,endReason='logout' WHERE contextId=?",
  ).run(new Date().toISOString(), a.contextId)
  await page.route("**/api/auth/session", (route) => route.abort())
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  )
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(page.getByText(p.name)).toBeHidden()
})

import { link, send } from "./auth.fixture"
test("AC-20 direct logout and Back never restore old content", async ({
  page,
}) => {
  const owner = await link(await bootstrap(page.request))
  const saved = await project(owner)
  await page.goto("/")
  await expect(page.getByText(saved.name)).toBeVisible()
  const result = await send({ ...owner, path: "/api/auth/logout", data: {} })
  expect(result.status()).toBe(204)
  await expect(page.getByText(saved.name)).toBeHidden({ timeout: 5000 })
  await page.goto("/health")
  await page.goBack()
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible()
  await expect(page.getByText(saved.name)).toHaveCount(0)
})
