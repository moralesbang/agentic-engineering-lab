import { expect, test } from "@playwright/test"

test("health endpoint checks the migrated SQLite database", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ status: "ok", database: "connected" })
})

test("local workspace opens without login and connects to the database", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible()
  await expect(page.getByRole("status")).toHaveText("Connected")
  await expect(page.getByRole("heading", { name: "No projects yet" })).toBeVisible()
})

test("navigates to health, detects a database error and recovers on refresh", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("status")).toHaveText("Connected")
  await page.getByRole("link", { name: "Application health" }).click()
  await expect(page).toHaveURL(/\/health$/)
  await expect(page.getByRole("status")).toContainText("All systems operational")
  await page.route("**/api/health", (route) =>
    route.fulfill({
      status: 503,
      json: { status: "unavailable", database: "unavailable" },
    }),
  )
  await page.getByRole("button", { name: "Check now" }).click()
  await expect(page.getByRole("status")).toContainText("Database unavailable")
  await expect(page.getByText("Responding", { exact: true })).toBeVisible()
  await page.unroute("**/api/health")
  await page.getByRole("button", { name: "Check now" }).click()
  await expect(page.getByRole("status")).toContainText("All systems operational")
  await expect(page.getByText("2 of 3 passed")).toBeVisible()
  await page.getByRole("link", { name: "Projects" }).click()
  await expect(page).toHaveURL("/")
})
