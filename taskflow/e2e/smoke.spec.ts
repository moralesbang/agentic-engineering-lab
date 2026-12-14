import { expect, test } from "@playwright/test"

test("health endpoint checks the migrated SQLite database", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ status: "ok", database: "connected" })
})

test("local workspace opens without login and connects to the database", async ({ page }) => {
  const pending = Promise.withResolvers<void>()
  await page.route("**/api/projects", async (route) => {
    await pending.promise
    await route.fulfill({ json: [] })
  })
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByRole("status")).toHaveAttribute("data-state", "healthy")
  const skeleton = page.getByTestId("projects-skeleton")
  await expect(skeleton).toBeVisible()
  await expect(skeleton).toHaveAttribute("aria-busy", "true")
  await expect(page.getByTestId("empty-projects")).toHaveCount(0)
  pending.resolve()
  await expect(page.getByTestId("empty-projects")).toBeVisible()
  await expect(skeleton).toHaveCount(0)
})

test("navigates to health, detects a database error and recovers on refresh", async ({ page }) => {
  await page.goto("/")
  const status = page.getByRole("status")
  await expect(status).toHaveAttribute("data-state", "healthy")
  await page.locator('a[href="/health"]').click()
  await expect(page).toHaveURL(/\/health$/)
  await expect(status).toHaveAttribute("data-state", "healthy")
  await page.route("**/api/health", (route) =>
    route.fulfill({
      status: 503,
      json: { status: "unavailable", database: "unavailable" },
    }),
  )
  const refresh = page.getByRole("main").getByRole("button")
  await expect(refresh).toHaveAccessibleName(/\S/)
  await refresh.click()
  await expect(status).toHaveAttribute("data-state", "database")
  await expect(page.getByTestId("api")).toHaveAttribute("data-state", "ok")
  await expect(page.getByTestId("database")).toHaveAttribute("data-state", "error")
  await page.unroute("**/api/health")
  await refresh.click()
  await expect(status).toHaveAttribute("data-state", "healthy")
  await expect(page.getByRole("list")).toHaveAttribute("data-passed", "2")
  await expect(page.getByRole("listitem")).toHaveCount(3)
  await page.getByTestId("back-to-projects").click()
  await expect(page).toHaveURL(/\/$/)
})

test("creates projects, preserves them on reload and rejects duplicate names", async ({ page }) => {
  const name = "Árbol " + crypto.randomUUID()
  await page.goto("/")
  const input = page.locator("#project-name")
  const description = page.locator("#project-description")
  const submit = page.getByTestId("project-form").getByRole("button")
  for (const control of [input, description, submit])
    await expect(control).toHaveAccessibleName(/\S/)
  await input.fill("   ")
  await submit.click()
  await expect(page.getByRole("alert")).toHaveAttribute("data-error", "required")
  await input.fill("  " + name + "  ")
  await description.fill("A new project")
  await submit.click()
  const items = page.getByRole("listitem")
  await expect(items.first()).toContainText(name)
  await expect(input).toHaveValue("")
  await expect(description).toHaveValue("")
  await input.fill("  " + name.toUpperCase() + " ")
  await submit.click()
  await expect(page.getByRole("alert")).toHaveAttribute("data-error", "duplicate")
  await expect(input).toHaveValue("  " + name.toUpperCase() + " ")
  await input.fill(name + " follow-up")
  await expect(input).toHaveAttribute("aria-invalid", "false")
  await expect(page.locator("#name-error")).toHaveCount(0)
  await submit.click()
  await expect(items.first()).toContainText(name + " follow-up")
  await expect(submit).toBeEnabled()
  await page.reload()
  await expect(items.first()).toContainText(name + " follow-up")
  await expect(items.nth(1)).toContainText(name)
  await expect(items.nth(1)).toContainText("A new project")
})

test("keeps the draft when saving fails and lets the user retry loading", async ({ page }) => {
  await page.route("**/api/projects", (route) => route.fulfill({ status: 503, json: {} }))
  await page.goto("/")
  await expect(page.getByTestId("empty-projects")).toHaveCount(0)
  await page.locator("#project-name").fill("Draft")
  await page.getByTestId("project-form").getByRole("button").click()
  await expect(page.getByTestId("project-form").getByRole("alert")).toBeVisible()
  await expect(page.locator("#project-name")).toHaveValue("Draft")
  await page.route("**/api/projects", (route) => route.fulfill({ json: [] }))
  await page.getByTestId("projects-load-error").getByRole("button").click()
  await expect(page.getByTestId("empty-projects")).toBeVisible()
})

test("keeps the saved project visible when the list refresh fails", async ({ page }) => {
  const project = {
    id: "saved",
    name: "Atlas",
    description: null,
    createdAt: "2026-01-02T12:00:00Z",
  }
  let saved = false
  await page.route("**/api/projects", (route) => {
    if (route.request().method() === "POST") {
      saved = true
      return route.fulfill({ status: 201, json: project })
    }
    return saved ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: [] })
  })
  await page.goto("/")
  await expect(page.getByTestId("empty-projects")).toBeVisible()
  await page.locator("#project-name").fill(project.name)
  await page.getByTestId("project-form").getByRole("button").click()

  await expect(page.getByTestId("projects-load-error")).toBeVisible()
  const item = page.getByRole("listitem")
  await expect(item).toContainText(project.name)
  await expect(item.locator("time")).toHaveAttribute("datetime", project.createdAt)
  await expect(page.locator("#project-name")).toHaveValue("")
})
