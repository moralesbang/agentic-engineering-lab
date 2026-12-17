import { expect } from "@playwright/test"
import { test, seeded, projects, legacy, check } from "./auth.fixture"
for (const registered of [false, true])
  test("project ownership " + String(registered), async ({ db, request }) => {
    const a = await seeded({ api: request, db, registered }),
      b = await seeded({ api: request, db, registered })
    legacy(db)
    const path = projects
    expect(await check({ ...a, path })).toEqual([])
    const data = { name: "Same", description: null }
    const first = await check({ ...a, path, data, status: 201 })
    await check({ ...b, path, data, status: 201 })
    await check({
      ...a,
      path,
      data: { ...data, ownerId: b.userId },
      status: 400,
    })
    const last = await check({
      ...a,
      path,
      data: { name: "Last" },
      status: 201,
    })
    expect(await check({ ...a, path })).toEqual([last, first])
  })
