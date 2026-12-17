import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  project,
  issue,
  records,
  check,
  projects,
  issues,
} from "./auth.fixture"
test("FR-05 AC-07 AC-08 lost cookie cannot reclaim by URL or user ID", async ({
  page,
  profile,
  db,
}) => {
  const a = await bootstrap(page.request),
    p = await project(a),
    i = await issue(a, p.id)
  const saved = await profile(page.request)
  const before = records(db)
  await page.context().clearCookies()
  const b = await bootstrap(page.request)
  expect(b.userId).not.toBe(a.userId)
  await page.goto("/projects/" + p.id + "/issues")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByText(i.title)).toHaveCount(0)
  expect(await check({ ...b, path: projects })).toEqual([])
  await check({ ...b, path: issues(p.id), status: 404 })
  await check({
    ...b,
    path: projects,
    data: { name: p.name, userId: a.userId },
    status: 400,
  })
  expect(await check({ api: saved, path: issues(p.id) })).toEqual([i])
  expect(records(db)).toEqual(before)
})
