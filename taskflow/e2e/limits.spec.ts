import { expect, type APIResponse } from "@playwright/test"
import {
  test,
  bootstrap,
  check,
  credentials,
  link,
  project,
  projects,
  records,
  send,
  session,
} from "./auth.fixture"

for (const limit of [
  "anonymous idle",
  "registered idle",
  "registered absolute",
]) {
  test(
    "FR-03 FR-05 AC-30 SEC-02 expired " +
      limit +
      " denies writes and enforces recovery policy",
    async ({ request, db }) => {
      const visitor = await bootstrap(request)
      const anonymous = limit === "anonymous idle"
      const user = anonymous ? visitor : await link(visitor)
      await project(user)
      const before = records(db)
      const day = 86400000
      const ago = (days: number) =>
        new Date(Date.now() - days * day).toISOString()
      const absolute = limit === "registered absolute"
      const result = db
        .prepare(
          "UPDATE Session SET createdAt=?, lastActivityAt=?, absoluteExpiresAt=? WHERE contextId=?",
        )
        .run(
          ago(anonymous ? 366 : absolute ? 91 : 32),
          ago(anonymous ? 366 : absolute ? 1 : 31),
          anonymous ? null : absolute ? ago(1) : ago(-58),
          user.contextId,
        )
      expect(result.changes).toBe(1)
      await check({
        ...user,
        path: projects,
        data: { name: crypto.randomUUID() },
        status: 401,
        code: "session_required",
      })
      expect(records(db)).toEqual(before)
      expect(await session(request)).toEqual({
        state: "signed_out",
        reason: anonymous ? "anonymous_expired" : "registered_expired",
      })
      if (!anonymous)
        await check({
          api: request,
          path: "/api/auth/bootstrap",
          data: { explicit: false },
          status: 409,
          code: "choice_required",
        })
      const replacement = await bootstrap(request, !anonymous)
      expect(replacement.userId).not.toBe(user.userId)
      expect(await check({ ...replacement, path: projects })).toEqual([])
    },
  )
}

async function limited(response: APIResponse) {
  expect(response.status()).toBe(429)
  expect((await response.json()).code).toBe("rate_limited")
  expect(Boolean(response.headers()["set-cookie"])).toBe(false)
  expect(response.headers()["retry-after"]).toMatch(/^[1-9]\d*$/)
  return Number(response.headers()["retry-after"])
}
test("FR-13 FR-10 FR-03 AC-02 AC-19 AC-23 AC-24 shared creation budget and logout", async ({
  request,
  profile,
}) => {
  const account = credentials(),
    a = await link(await bootstrap(request), account)
  for (let n = 1; n < 19; n++) await bootstrap(await profile())
  const create = async () =>
    send({
      api: await profile(),
      path: "/api/auth/bootstrap",
      data: { explicit: false },
    })
  const pair = await Promise.all([create(), create()])
  expect(pair.map((r) => r.status()).sort((x, y) => x - y)).toEqual([201, 429])
  await limited(pair.find((r) => r.status() === 429)!)
  expect(
    await check({
      ...a,
      path: "/api/auth/bootstrap",
      data: { explicit: false },
    }),
  ).toMatchObject({ userId: a.userId })
  const replay = await profile(request)
  await check({ ...a, path: "/api/auth/logout", data: {}, status: 204 })
  await limited(
    await send({
      api: request,
      path: "/api/auth/bootstrap",
      data: { explicit: true },
    }),
  )
  await check({ api: replay, path: projects, status: 401 })
  expect(await session(request)).toEqual({
    state: "signed_out",
    reason: "logout",
  })
  await check({
    api: request,
    contextId: "signed-out",
    path: "/api/auth/sign-in",
    data: { ...account, confirmLoss: false },
  })
})
test("FR-13 AC-23 AC-24 five duplicate links per anonymous user", async ({
  request,
  profile,
}) => {
  const account = credentials()
  await link(await bootstrap(await profile()), account)
  const user = await bootstrap(request)
  const options = { ...user, path: "/api/auth/link", data: account }
  for (let n = 0; n < 5; n++)
    await check({ ...options, status: 409, code: "email_taken" })
  await limited(await send({ ...options, data: credentials() }))
  expect((await session(request)).contextId).toBe(user.contextId)
  await link(await bootstrap(await profile()))
})
for (const budget of ["email", "combined IP"]) {
  test(
    "FR-13 AC-23 AC-24 sign-in budget by " + budget,
    async ({ request, profile, db }) => {
      const account = credentials()
      const byEmail = budget === "email"
      const options = {
        api: request,
        path: "/api/auth/sign-in",
        contextId: "signed-out",
      }
      const data = { ...account, confirmLoss: false }
      const user = await bootstrap(await profile())
      if (!byEmail) await link(user)
      for (let n = 0; n < (byEmail ? 10 : 59); n++) {
        const email = byEmail
          ? n % 2
            ? account.email
            : " " + account.email.toUpperCase() + " "
          : credentials().email
        await check({
          ...options,
          data: { ...data, email },
          status: 401,
          code: "invalid_credentials",
        })
      }
      const count = () =>
        db.prepare("SELECT count(*) AS n FROM Attempt").get()?.n
      const before = count()
      const wait = await limited(await send({ ...options, data }))
      expect(
        await limited(await send({ ...options, api: await profile(), data })),
      ).toBeLessThanOrEqual(wait)
      expect(count()).toBe(before)
      if (byEmail) await link(user)
      else
        await limited(
          await send({
            ...(await bootstrap(await profile())),
            path: "/api/auth/link",
            data: credentials(),
          }),
        )
      // Move all admitted events outside even the longest window.
      db.prepare("UPDATE Attempt SET occurredAt=?").run(
        new Date(Date.now() - 7200000).toISOString(),
      )
      await check({
        ...options,
        data,
        status: 401,
        code: "invalid_credentials",
      })
    },
  )
}
