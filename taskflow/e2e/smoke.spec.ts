import { expect } from "@playwright/test"
import { test, bootstrap, project } from "./auth.fixture"

test("health endpoint checks the migrated SQLite database", async ({
  request,
}) => {
  const response = await request.get("/api/health")
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ status: "ok", database: "connected" })
})

test("local workspace opens without login and connects to the database", async ({
  page,
}) => {
  const pending = Promise.withResolvers<void>()
  await page.route("**/api/projects", async (route) => {
    await pending.promise
    await route.fulfill({ json: [] })
  })
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await expect(page.getByRole("status")).toHaveAttribute(
    "data-state",
    "healthy",
  )
  const skeleton = page.getByTestId("projects-skeleton")
  await expect(skeleton).toBeVisible()
  await expect(skeleton).toHaveAttribute("aria-busy", "true")
  await expect(page.getByTestId("empty-projects")).toHaveCount(0)
  pending.resolve()
  await expect(page.getByTestId("empty-projects")).toBeVisible()
  await expect(skeleton).toHaveCount(0)
})

test("navigates to health, detects a database error and recovers on refresh", async ({
  page,
}) => {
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
  await expect(page.getByTestId("database")).toHaveAttribute(
    "data-state",
    "error",
  )
  await page.unroute("**/api/health")
  await refresh.click()
  await expect(status).toHaveAttribute("data-state", "healthy")
  await expect(page.getByRole("list")).toHaveAttribute("data-passed", "2")
  await expect(page.getByRole("listitem")).toHaveCount(3)
  await page.getByTestId("back-to-projects").click()
  await expect(page).toHaveURL(/\/$/)
})

test("creates projects, preserves them on reload and rejects duplicate names", async ({
  page,
}) => {
  const name = "Árbol " + crypto.randomUUID()
  await page.goto("/")
  const input = page.locator("#project-name")
  const description = page.locator("#project-description")
  const form = page.getByTestId("project-form")
  const submit = form.getByRole("button")
  const error = form.getByRole("alert")
  for (const control of [input, description, submit])
    await expect(control).toHaveAccessibleName(/\S/)
  await input.fill("   ")
  await input.press("Enter")
  await expect(error).toHaveAttribute("data-error", "required")
  await expect(input).toHaveAccessibleDescription(/\S/)
  await expect(input).toHaveAttribute("aria-invalid", "true")
  await input.fill("  ")
  await expect(error).toHaveCount(0)
  await expect(input).toHaveAttribute("aria-invalid", "false")
  await input.fill("  " + name + "  ")
  await description.fill("A new project")
  await input.press("Enter")
  const items = page.getByRole("listitem")
  await expect(items.first()).toContainText(name)
  await expect(input).toHaveValue("")
  await expect(description).toHaveValue("")
  await input.fill("  " + name.toUpperCase() + " ")
  await submit.click()
  await expect(error).toHaveAttribute("data-error", "duplicate")
  await expect(input).toHaveAccessibleDescription(/\S/)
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

test("keeps the draft when saving fails and lets the user retry loading", async ({
  page,
}) => {
  const save = Promise.withResolvers<void>()
  await page.route("**/api/projects", async (route) => {
    if (route.request().method() === "POST") await save.promise
    return route.fulfill({ status: 503, json: {} })
  })
  await page.goto("/")
  await expect(page.getByTestId("empty-projects")).toHaveCount(0)
  const form = page.getByTestId("project-form")
  const input = page.locator("#project-name")
  const description = page.locator("#project-description")
  const submit = form.getByRole("button")
  await input.fill("Draft")
  await description.fill("Draft description")
  await submit.click()
  await expect(form).toHaveAttribute("aria-busy", "true")
  for (const control of [input, description, submit])
    await expect(control).toBeDisabled()
  save.resolve()
  await expect(form.getByRole("alert")).toBeVisible()
  await expect(input).toHaveValue("Draft")
  await expect(description).toHaveValue("Draft description")
  await expect(submit).toBeEnabled()
  await page.route("**/api/projects", (route) => route.fulfill({ json: [] }))
  await page.getByTestId("projects-load-error").getByRole("button").click()
  await expect(page.getByTestId("empty-projects")).toBeVisible()
})

test("keeps the saved project visible when the list refresh fails", async ({
  page,
}) => {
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
    return saved
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({ json: [] })
  })
  await page.goto("/")
  await expect(page.getByTestId("empty-projects")).toBeVisible()
  await page.locator("#project-name").fill(project.name)
  await page.getByTestId("project-form").getByRole("button").click()

  await expect(page.getByTestId("projects-load-error")).toBeVisible()
  const item = page.getByRole("listitem")
  await expect(item).toContainText(project.name)
  await expect(item.locator("time")).toHaveAttribute(
    "datetime",
    project.createdAt,
  )
  await expect(page.locator("#project-name")).toHaveValue("")
})

test("assigns, moves and reopens an issue in its own project", async ({
  page,
}) => {
  const names = [
    "Workflow " + crypto.randomUUID(),
    "Empty " + crypto.randomUUID(),
  ]
  const user = await bootstrap(page.request)
  for (const name of names) await project(user, name)
  await page.goto("/")
  await page.getByRole("link", { name: names[0], exact: true }).click()
  const form = page.getByRole("form")
  await expect(form.getByRole("textbox")).toHaveCount(3)
  for (const field of await form.getByRole("textbox").all())
    await expect(field).toHaveAccessibleName(/\S/)
  const title = page.locator("#issue-title")
  const description = page.locator("#issue-description")
  const createAssignee = page.locator("#issue-assignee")
  const submit = form.getByRole("button")
  const issuePosts: string[] = []
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/issues"))
      issuePosts.push(request.url())
  })
  await expect(submit).toHaveAccessibleName(/\S/)
  await expect(submit).toBeDisabled()
  await title.fill("   ")
  await expect(submit).toBeDisabled()
  await form.evaluate((element: HTMLFormElement) => element.requestSubmit())
  await title.fill("Review navigation")
  await description.fill("Review the workspace links")
  await createAssignee.fill("Sam")
  await title.press("Enter")
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "Review navigation" })
  await expect(row).toHaveAttribute("data-status", "todo")
  for (const field of [title, description, createAssignee])
    await expect(field).toHaveValue("")
  await expect(submit).toBeDisabled()
  expect(issuePosts).toHaveLength(1)
  await expect(row).toContainText("Review the workspace links")
  const assignee = row.getByRole("textbox")
  await expect(assignee).toHaveAccessibleName(/\S/)
  await expect(assignee).toHaveValue("Sam")
  for (const name of ["Ada", "Jo"]) {
    await assignee.fill(name)
    await row.getByTestId("save-assignment").click()
    await expect(row.getByTestId("saved-assignee")).toHaveText(name)
  }
  for (const status of ["in_progress", "done", "in_progress"]) {
    const action = row.locator(`button[data-target="${status}"]`)
    await expect(action).toHaveAccessibleName(/\S/)
    await action.click()
    await expect(row).toHaveAttribute("data-status", status)
  }
  await row.getByTestId("clear-assignment").click()
  await expect(assignee).toHaveValue("")
  await page.reload()
  await expect(row).toHaveAttribute("data-status", "in_progress")
  await expect(assignee).toHaveValue("")
  await page.getByTestId("back-to-projects").click()
  await page.getByRole("link", { name: names[1], exact: true }).click()
  await expect(page.getByTestId("empty-issues")).toBeVisible()
  await expect(row).toHaveCount(0)
})

test("retains issue drafts and refreshes a stale revision before retry", async ({
  page,
}) => {
  const path = "/api/projects/review/issues"
  const issue = {
    id: "issue",
    projectId: "review",
    title: "Review",
    description: null,
    assignee: null as string | null,
    status: "todo",
    revision: 0,
    createdAt: new Date().toISOString(),
  }
  const initial = Promise.withResolvers<void>()
  const create = Promise.withResolvers<void>()
  const refresh = Promise.withResolvers<void>()
  let missing = true
  await page.route(path, async (route) => {
    if (route.request().method() === "POST") {
      await create.promise
      return route.fulfill({ status: 503, json: {} })
    }
    await initial.promise
    if (issue.revision === 1) await refresh.promise
    return missing
      ? route.fulfill({ status: 404, json: {} })
      : route.fulfill({ json: [issue] })
  })
  await page.route(path + "/issue", (route) => {
    const patch = route.request().postDataJSON()
    if (patch.revision === 0) {
      Object.assign(issue, {
        revision: 1,
        assignee: "Jo",
        status: "in_progress",
      })
      return route.fulfill({ status: 409, json: {} })
    }
    expect(patch).toEqual({ revision: 1, assignee: "Draft" })
    Object.assign(issue, { revision: 2, assignee: "Draft" })
    return route.fulfill({ json: issue })
  })
  await page.goto("/projects/review/issues")
  const region = page.getByRole("region")
  await expect(region).toHaveAttribute("aria-busy", "true")
  await expect(region.locator("[aria-hidden=true]").first()).toBeVisible()
  initial.resolve()
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(page.getByTestId("empty-issues")).toHaveCount(0)
  missing = false
  await page.getByRole("alert").getByRole("button").click()
  const form = page.getByRole("form")
  const draft = [
    { id: "#issue-title", value: "Draft title" },
    { id: "#issue-description", value: "Draft description" },
    { id: "#issue-assignee", value: "Draft assignee" },
  ]
  for (const { id, value } of draft) await form.locator(id).fill(value)
  const submit = form.getByRole("button")
  await submit.click()
  await expect(form).toHaveAttribute("aria-busy", "true")
  for (const { id } of draft) await expect(form.locator(id)).toBeDisabled()
  await expect(submit).toBeDisabled()
  create.resolve()
  await expect(form.getByRole("alert")).toBeVisible()
  for (const { id, value } of draft) {
    await expect(form.locator(id)).toHaveValue(value)
    await expect(form.locator(id)).toBeEditable()
  }
  await expect(submit).toBeEnabled()
  const row = region.getByRole("listitem")
  await row.getByRole("textbox").fill("Draft")
  await row.getByTestId("save-assignment").click()
  await expect(region).toHaveAttribute("aria-busy", "true")
  await expect(row.getByRole("textbox")).toBeDisabled()
  await expect(row).toHaveAttribute("data-status", "todo")
  refresh.resolve()
  await expect(row.getByRole("alert")).toBeVisible()
  await expect(row.getByTestId("saved-assignee")).toHaveText("Jo")
  await expect(row).toHaveAttribute("data-status", "in_progress")
  await expect(row.getByRole("textbox")).toHaveValue("Draft")
  await row.getByTestId("save-assignment").click()
  await expect(row.getByTestId("saved-assignee")).toHaveText("Draft")
})

import { chromium } from "@playwright/test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { origin, session } from "./auth.fixture"

test("AC-04 profile survives a browser restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "taskflow-profile-"))
  const start = () => chromium.launchPersistentContext(dir, { baseURL: origin })
  try {
    const first = await start()
    let userId: string
    try {
      const page = await first.newPage()
      await page.goto("/")
      await expect(page.locator("#project-name")).toBeEnabled()
      userId = (await session(page.request)).userId
    } finally {
      await first.close()
    }
    const second = await start()
    try {
      expect((await session(second.request)).userId).toBe(userId)
    } finally {
      await second.close()
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
