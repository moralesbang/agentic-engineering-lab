import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  link,
  project,
  credentials,
  send,
} from "./auth.fixture"
test("AC-31 direct switch without broadcast cannot leave old work visible", async ({
  page,
  profile,
}) => {
  const account = credentials()
  const owner = await link(await bootstrap(await profile()), account)
  const incoming = await project(owner)
  const a = await bootstrap(page.request),
    p = await project(a)
  await page.goto("/")
  await expect(page.getByText(p.name)).toBeVisible()
  const result = await send({
    ...a,
    path: "/api/auth/sign-in",
    data: { ...account, confirmLoss: true },
  })
  expect(result.status()).toBe(200)
  await expect(page.getByText(p.name)).toBeHidden({ timeout: 5000 })
  await expect(page.getByText(incoming.name)).toBeVisible()
})
test("suspension also masks private account details", async ({ page }) => {
  const a = await link(await bootstrap(page.request))
  await page.goto("/")
  await page.getByRole("button", { name: "Account", exact: true }).click()
  await expect(page.getByText(a.email!)).toBeVisible()
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  )
  await expect(page.getByText(a.email!)).toBeHidden({ timeout: 1000 })
})

for (const action of ["logout", "sign-in"]) {
  test(
    "AC-20 AC-31 stalled validation across " + action,
    async ({ page, profile }) => {
      const account = credentials()
      const anonymous = await bootstrap(page.request)
      const owner = action === "logout" ? await link(anonymous) : anonymous
      if (action === "sign-in")
        await link(await bootstrap(await profile()), account)
      const saved = await project(owner)
      const now = Date.now()
      await page.clock.install({ time: now })
      await page.goto("/")
      const content = page.getByText(saved.name)
      await expect(content).toBeVisible()
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100))
      const captured = Promise.withResolvers<void>()
      const resume = Promise.withResolvers<void>()
      await page.route(
        "**/api/auth/session",
        async (route) => {
          const response = await route.fetch()
          captured.resolve()
          await resume.promise
          await route.fulfill({ response })
        },
        { times: 1 },
      )
      await page.clock.runFor(2000)
      await captured.promise
      try {
        const result = await send({
          ...owner,
          path: "/api/auth/" + action,
          data: action === "logout" ? {} : { ...account, confirmLoss: true },
        })
        expect(result.status()).toBe(action === "logout" ? 204 : 200)
        await page.clock.runFor(5000)
        await expect(content).toBeHidden()
        await expect(page.locator("#project-name")).toBeDisabled()
      } finally {
        resume.resolve()
      }
      await expect(content).toHaveCount(0)
      await expect(
        page.getByRole("button", {
          name: action === "logout" ? /sign in/i : /log out/i,
        }),
      ).toBeVisible()
    },
  )
}

test("AC-31 late project save stays with its original owner", async ({
  page,
  profile,
}) => {
  const account = credentials()
  const target = await link(await bootstrap(await profile()), account)
  const incoming = await project(target)
  const owner = await bootstrap(page.request)
  await page.goto("/")
  const name = crypto.randomUUID()
  const input = page.locator("#project-name")
  await input.fill(name)
  const saved = Promise.withResolvers<number>()
  const release = Promise.withResolvers<void>()
  await page.route("**/api/projects", async (route) => {
    if (route.request().method() !== "POST") return route.continue()
    const response = await route.fetch()
    saved.resolve(response.status())
    await release.promise
    await route.fulfill({ response })
  })
  const reply = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/projects") &&
      response.request().method() === "POST",
  )
  try {
    await input.press("Enter")
    expect(await saved.promise).toBe(201)
    const result = await send({
      ...owner,
      path: "/api/auth/sign-in",
      data: { ...account, confirmLoss: true },
    })
    expect(result.status()).toBe(200)
    await expect(page.getByText(incoming.name)).toBeVisible()
    await input.fill("New draft")
  } finally {
    release.resolve()
  }
  await (await reply).finished()
  await expect(page.getByText(name)).toHaveCount(0)
  await expect(input).toHaveValue("New draft")
  const rows = await page.request.get("/api/projects")
  expect(await rows.json()).toEqual([incoming])
})
