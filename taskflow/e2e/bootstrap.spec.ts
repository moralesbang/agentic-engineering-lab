import { expect } from "@playwright/test"
import {
  test,
  bootstrap,
  check,
  session,
  send,
  seeded,
  origin,
} from "./auth.fixture"
import { prefix } from "../src/server/auth/cookies.server"
const path = "/api/auth/bootstrap"
test("bootstrap rollback, passive inspection and free reuse after exhaustion", async ({
  request,
  db,
  profile,
}) => {
  const count = () => db.prepare("SELECT count(*) AS n FROM User").get()?.n
  const before = count()
  expect(await session(request)).toEqual({
    state: "signed_out",
    reason: "fresh",
  })
  db.exec(
    "CREATE TRIGGER refuse BEFORE INSERT ON Session BEGIN SELECT RAISE(ABORT,'reject'); END",
  )
  try {
    await check({ api: request, path, data: { explicit: false }, status: 503 })
  } finally {
    db.exec("DROP TRIGGER refuse")
  }
  expect(count()).toBe(before)
  const user = await bootstrap(request)
  for (let i = 2; i < 20; i++) await bootstrap(await profile())
  await check({
    api: await profile(),
    path,
    data: { explicit: false },
    status: 429,
  })
  expect(await check({ ...user, path, data: { explicit: false } })).toEqual(
    await session(request),
  )
})
test("invalid and registered expiry require a choice", async ({
  request,
  db,
}) => {
  const r = await seeded({ db, api: request, registered: true })
  db.prepare("UPDATE Session SET absoluteExpiresAt=? WHERE contextId=?").run(
    new Date(0).toISOString(),
    r.contextId,
  )
  for (const headers of [
    r.headers,
    { Cookie: prefix(origin) + "x=invalid" },
    { Cookie: prefix(origin) + "logout=1" },
  ]) {
    await check({
      api: request,
      path,
      data: { explicit: false },
      headers,
      status: 409,
      code: "choice_required",
    })
    expect(
      (
        await send({ api: request, path, data: { explicit: true }, headers })
      ).status(),
    ).toBe(201)
  }
})
