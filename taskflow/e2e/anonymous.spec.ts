import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  check,
  session,
  project,
  issue,
  issues,
  projects,
  records,
  link,
  legacy,
} from "./auth.fixture"

test("FR-01 AC-01 public health works without issuing cookies", async ({
  page,
}) => {
  await page.goto("/health")
  await expect(page.getByTestId("database")).toHaveAttribute("data-state", "ok")
  expect((await page.context().cookies()).length).toBe(0)
  expect(await check({ api: page.request, path: "/api/health" })).toEqual({
    status: "ok",
    database: "connected",
  })
})
test("FR-01 FR-03 AC-01 AC-02 session inspection is passive and reload reuses identity", async ({
  page,
  db,
}) => {
  expect(await session(page.request)).toEqual({
    state: "signed_out",
    reason: "fresh",
  })
  const count = () =>
    Number(db.prepare("SELECT count(*) AS n FROM User").get()?.n)
  const before = count()
  await page.goto("/health")
  await check({ api: page.request, path: "/api/health" })
  expect(count()).toBe(before)
  await page.goto("/")
  await expect(page.locator("#project-name")).toBeEnabled()
  const a = await session(page.request)
  expect(a.state).toBe("anonymous")
  await page.reload()
  await expect(page.locator("#project-name")).toBeEnabled()
  expect(await session(page.request)).toMatchObject({
    userId: a.userId,
    contextId: a.contextId,
  })
  expect(count()).toBe(before + 1)
})

test("FR-01 FR-04 AC-05 AC-06 concurrent tabs share one workspace, separate browser does not", async ({
  page,
  browser,
  db,
}) => {
  const second = await page.context().newPage()
  const count = () =>
    db
      .prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='User'")
      .get()?.n
      ? Number(db.prepare("SELECT count(*) AS n FROM User").get()?.n)
      : 0
  const before = count()
  await Promise.all([page.goto("/"), second.goto("/")])
  for (const tab of [page, second])
    await expect(tab.locator("#project-name")).toBeEnabled()
  const name = crypto.randomUUID()
  await page.locator("#project-name").fill(name)
  await page.locator("#project-name").press("Enter")
  await expect(
    page.getByRole("listitem").filter({ hasText: name }),
  ).toBeVisible()
  await second.reload()
  await expect(
    second.getByRole("listitem").filter({ hasText: name }),
  ).toBeVisible()
  expect.soft(count()).toBe(before + 1)
  const isolated = await browser.newPage()
  try {
    await isolated.goto("/")
    await expect(isolated.locator("#project-name")).toBeEnabled()
    const rows = await check<{ name: string }[]>({
      api: isolated.request,
      path: projects,
    })
    expect(rows.some((row) => row.name === name)).toBe(false)
  } finally {
    await isolated.close()
  }
})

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
test("FR-17 AC-33 first visitor cannot list unassigned work", async ({
  page,
  db,
}) => {
  const { id } = legacy(db)
  await page.goto("/")
  await expect(page.locator("#project-name")).toBeEnabled()
  const rows = await check<{ id: string }[]>({
    api: page.request,
    path: projects,
  })
  expect(rows.some((row) => row.id === id)).toBe(false)
})
test("FR-02 FR-03 AC-03 AC-04 anonymous issue lifecycle survives reopening with saved cookies", async ({
  request,
  browser,
}) => {
  const a = await bootstrap(request),
    p = await project(a),
    i = await issue(a, p.id)
  let revision = 0
  for (const change of [
    { assignee: "Sam" },
    { assignee: null },
    { status: "in_progress" },
    { status: "done" },
    { status: "in_progress" },
  ]) {
    const result = await check({
      ...a,
      path: issues(p.id) + "/" + i.id,
      method: "PATCH",
      data: { revision, ...change },
    })
    expect(result).toMatchObject({ ...change, revision: ++revision })
  }
  const reopened = await browser.newPage({
    storageState: await request.storageState(),
  })
  try {
    await reopened.goto("/projects/" + p.id + "/issues")
    await expect(reopened.getByText(i.title, { exact: true })).toBeVisible()
    const api = reopened.request
    expect(await check({ api, path: projects })).toEqual([p])
    expect(await check({ api, path: issues(p.id) })).toEqual([
      { ...i, status: "in_progress", revision },
    ])
  } finally {
    await reopened.close()
  }
})
for (const width of [390, 1280]) {
  test(
    "FR-06 FR-11 FR-12 AC-09 AC-21 AC-22 keyboard link and loss guidance at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 850 })
      await page.goto("/")
      const control = page.getByRole("button", {
        name: /link|register|create account|sign up/i,
      })
      await expect(control).toBeVisible()
      await expect(control.locator('svg[aria-hidden="true"]')).toHaveCount(1)
      await expect(
        page.getByRole("button", { name: /log out|sign out/i }),
      ).toHaveCount(0)
      await control.focus()
      await expect(control).toBeFocused()
      await control.press("Enter")
      for (const topic of [
        /clear|delet/i,
        /inactiv/i,
        /permanent|forever/i,
        /sign in|log in/i,
        /reset|recover/i,
      ])
        await expect(page.getByText(topic).first()).toBeVisible()
      await expect(page.locator('input[type="password"]')).toHaveAccessibleName(
        /./,
      )
    },
  )
  test(
    "FR-06 FR-11 AC-10 AC-21 registered controls on both pages at " + width,
    async ({ page }) => {
      const owner = await link(await bootstrap(page.request)),
        p = await project(owner)
      await page.setViewportSize({ width, height: 850 })
      for (const path of ["/", "/projects/" + p.id + "/issues"]) {
        await page.goto(path)
        await expect(
          page.getByRole("button", { name: /log out|sign out/i }),
        ).toBeVisible()
        await expect(
          page.getByRole("button", {
            name: /link|register|create account|sign up/i,
          }),
        ).toHaveCount(0)
      }
    },
  )
}
test("FR-01 FR-16 AC-29 failed bootstrap blocks writes until retry", async ({
  page,
}) => {
  await page.route("**/api/auth/bootstrap", (route) =>
    route.fulfill({
      status: 503,
      json: { code: "unavailable", error: "Unavailable" },
    }),
  )
  await page.goto("/")
  await expect.soft(page.getByRole("alert").first()).toBeVisible()
  await expect(page.locator("#project-name:enabled")).toHaveCount(0)
  await page.unroute("**/api/auth/bootstrap")
  await page.getByRole("button", { name: /retry|try again/i }).click()
  await expect(page.locator("#project-name")).toBeEnabled()
  expect((await session(page.request)).state).toBe("anonymous")
})
test("FR-04 FR-10 FR-15 AC-20 AC-31 logout masks work before reply and invalidates sibling", async ({
  page,
}) => {
  const a = await link(await bootstrap(page.request)),
    p = await project(a)
  const sibling = await page.context().newPage()
  for (const tab of [page, sibling]) {
    await tab.goto("/")
    await expect(
      tab.getByRole("listitem").filter({ hasText: p.name }),
    ).toBeVisible()
  }
  const gate = Promise.withResolvers<void>()
  await page.route("**/api/auth/logout", async (route) => {
    await gate.promise
    await route.continue()
  })
  try {
    await page.getByRole("button", { name: /log out|sign out/i }).click()
    await expect(page.getByText(p.name)).toBeHidden()
    await expect(page.locator("#project-name:enabled")).toHaveCount(0)
  } finally {
    gate.resolve()
  }
  await sibling.bringToFront()
  await expect(sibling.getByText(p.name)).toBeHidden()
  await page.reload()
  await expect(page.locator("#project-name")).toBeEnabled()
  await expect(page.getByText(p.name)).toBeHidden()
})

test("FR-01 FR-16 AC-29 bootstrap cookie not retained blocks saving", async ({
  page,
  request,
}) => {
  // Use an isolated cookie jar so the browser never receives the server cookie.
  await page.route("**/api/auth/bootstrap", async (route) => {
    const response = await request.fetch(route.request())
    const headers = response.headers()
    delete headers["set-cookie"]
    await route.fulfill({
      status: response.status(),
      body: await response.body(),
      headers,
    })
  })
  await page.goto("/")
  await expect.soft(page.getByRole("alert").first()).toBeVisible()
  await expect(page.locator("#project-name:enabled")).toHaveCount(0)
  await page.unroute("**/api/auth/bootstrap")
  await page.getByRole("button", { name: /retry|try again/i }).click()
  await expect(page.locator("#project-name")).toBeEnabled()
  expect((await session(page.request)).state).toBe("anonymous")
})
