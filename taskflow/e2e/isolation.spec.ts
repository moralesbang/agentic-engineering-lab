import { expect } from "@playwright/test"
import { test, origin } from "./auth.fixture"

test("page requests share the browser cookie jar and independent profiles start empty", async ({
  page,
  profile,
  db,
}) => {
  const marker = crypto.randomUUID()
  await page
    .context()
    .addCookies([
      { url: origin, name: "isolation", value: marker, httpOnly: true },
    ])
  expect(
    (await page.request.storageState()).cookies.some(
      (cookie) => cookie.value === marker,
    ),
  ).toBe(true)
  const separate = await profile()
  expect((await separate.storageState()).cookies).toHaveLength(0)
  const clone = await profile(page.request)
  await page.context().clearCookies()
  expect(
    (await clone.storageState()).cookies.some(
      (cookie) => cookie.value === marker,
    ),
  ).toBe(true)
  expect((await page.request.storageState()).cookies).toHaveLength(0)
  expect(db.prepare("PRAGMA database_list").get()?.file).toMatch(
    /taskflow-e2e-[^/]+\/smoke\.db$/,
  )
  if (
    db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='Attempt'",
      )
      .get()
  ) {
    expect(db.prepare("SELECT count(*) AS n FROM Attempt").get()?.n).toBe(0)
  }
})
