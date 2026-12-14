import { expect, test } from "@playwright/test"

test("health endpoint checks the migrated SQLite database", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ status: "ok", database: "connected" })
})

test("local workspace opens without login and connects to the database", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByRole("status")).toHaveAttribute("data-state", "healthy")
  await expect(page.getByTestId("empty-projects")).toBeVisible()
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
