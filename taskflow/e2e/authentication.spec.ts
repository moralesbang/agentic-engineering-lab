import { expect, type APIRequestContext } from "@playwright/test"
import {
  test,
  bootstrap,
  check,
  credentials,
  issue,
  issues,
  link,
  project,
  projects,
  records,
  send,
  session,
  type Client,
  type Identity,
} from "./auth.fixture"

const register = "/api/auth/link"
const login = "/api/auth/sign-in"
const logout = "/api/auth/logout"
const signedOut = (api: APIRequestContext) => ({ api, contextId: "signed-out" })
const signIn = (
  client: Client,
  account: ReturnType<typeof credentials>,
  confirmLoss = false,
) =>
  check<Identity>({ ...client, path: login, data: { ...account, confirmLoss } })
const deny = (api: APIRequestContext) =>
  check({ api, path: projects, status: 401, code: "session_required" })

for (const path of [register, logout]) {
  test(
    "FR-07 FR-10 AC-11 AC-19 SEC-02 requires active session " + path,
    async ({ request }) => {
      await check({
        api: request,
        path,
        data: path === register ? credentials() : {},
        status: 401,
        code: "session_required",
      })
    },
  )
}
test("FR-09 AC-18 unknown sign-in from signed out", async ({ request }) => {
  await check({
    ...signedOut(request),
    path: login,
    data: { ...credentials(), confirmLoss: false },
    status: 401,
    code: "invalid_credentials",
  })
})

test("FR-07 FR-08 AC-11 AC-14 AC-15a SEC-02 SEC-03 rotation preserves every field and supports revalidation", async ({
  request,
  profile,
  db,
}) => {
  const a = await bootstrap(request)
  const cookies = (await request.storageState()).cookies
  expect(cookies.length).toBe(1)
  expect(cookies[0]?.httpOnly).toBe(true)
  expect(cookies[0]?.sameSite).toBe("Lax")
  expect(cookies[0]?.path).toBe("/")
  expect(cookies[0]?.expires).toBeGreaterThan(Date.now() / 1000)
  const replay = await profile(request)
  const p = await project(a),
    i = await issue(a, p.id, "Alex")
  const changed = await check({
    ...a,
    path: issues(p.id) + "/" + i.id,
    method: "PATCH",
    data: { revision: 0, status: "in_progress" },
  })
  const before = records(db)
  const count = () => db.prepare("SELECT count(*) AS n FROM User").get()
  const users = count(),
    account = credentials()
  // Ignore the response body and recover solely through the cookie jar.
  expect((await send({ ...a, path: register, data: account })).status()).toBe(
    200,
  )
  const current = await session(request)
  expect(current).toMatchObject({
    userId: a.userId,
    state: "registered",
    email: account.email,
    hasSavedWork: true,
  })
  expect(current.contextId).not.toBe(a.contextId)
  expect(count()).toEqual(users)
  expect(records(db)).toEqual(before)
  await deny(replay)
  expect(await check({ api: request, path: projects })).toEqual([p])
  expect(await check({ api: request, path: issues(p.id) })).toEqual([changed])
})

for (const length of [14, 15, 128, 129]) {
  test("FR-07 AC-12 password code points " + length, async ({ request }) => {
    const a = await bootstrap(request)
    const account = credentials()
    account.password =
      " " + account.password.slice(1, 11) + "x".repeat(length - 13) + "😀 "
    if (length === 15 || length === 128) await link(a, account)
    else {
      const error = await check<{ fields: { password: string } }>({
        ...a,
        path: register,
        data: account,
        status: 400,
        code: "invalid_fields",
      })
      expect(error.fields.password).toMatch(/./)
      expect(await session(request)).toMatchObject({
        state: "anonymous",
        contextId: a.contextId,
      })
    }
  })
}
for (const kind of ["empty", "malformed", "254", "255"]) {
  test("FR-07 AC-12 email " + kind, async ({ request }) => {
    const a = await bootstrap(request)
    const account = credentials()
    const prefix =
      account.email.split("@")[0] +
      "@" +
      "a".repeat(60) +
      "." +
      "b".repeat(60) +
      "." +
      "c".repeat(60) +
      "."
    account.email =
      kind === "empty"
        ? ""
        : kind === "malformed"
          ? "bad@@example.test"
          : prefix.padEnd(Number(kind), "d")
    if (kind === "254") await link(a, account)
    else {
      const error = await check<{ fields: { email: string } }>({
        ...a,
        path: register,
        data: account,
        status: 400,
        code: "invalid_fields",
      })
      expect(error.fields.email).toMatch(/./)
      expect(await session(request)).toMatchObject({
        state: "anonymous",
        contextId: a.contextId,
      })
    }
  })
}
test("FR-07 FR-08 AC-13 duplicate email never replaces either workspace or password", async ({
  request,
  profile,
  db,
}) => {
  const account = credentials(),
    a = await bootstrap(request),
    b = await bootstrap(await profile())
  const p = await project(a),
    q = await project(b)
  const owner = await link(a, account)
  const before = records(db)
  const replacement = credentials().password
  for (const email of [
    account.email,
    account.email.toUpperCase(),
    " " + account.email + " ",
  ]) {
    const error = await check({
      ...b,
      path: register,
      data: { email, password: replacement },
      status: 409,
      code: "email_taken",
    })
    expect(JSON.stringify(error).includes(owner.userId)).toBe(false)
    expect(await session(b.api)).toMatchObject({
      state: "anonymous",
      contextId: b.contextId,
    })
  }
  expect(records(db)).toEqual(before)
  expect(await check({ ...owner, path: projects })).toEqual([p])
  expect(await check({ ...b, path: projects })).toEqual([q])
  const fresh = signedOut(await profile())
  await check({
    ...fresh,
    path: login,
    data: { ...account, password: replacement, confirmLoss: false },
    status: 401,
    code: "invalid_credentials",
  })
  expect((await signIn(fresh, account)).userId).toBe(owner.userId)
})

for (const variant of [
  "two owners",
  "identical",
  "different password",
  "different email",
]) {
  test(
    "FR-07 FR-08 AC-32 concurrent registration " + variant,
    async ({ request, profile, db }) => {
      const a = await bootstrap(request),
        independent = variant === "two owners"
      const b = independent
        ? await bootstrap(await profile())
        : { ...a, api: await profile(request) }
      await project(a)
      if (independent) await project(b)
      const before = records(db)
      const first = credentials()
      const second = { ...first }
      if (independent) second.email = " " + first.email.toUpperCase() + " "
      if (variant === "different password" || independent)
        second.password = credentials().password
      if (variant === "different email") second.email = credentials().email
      const [left, right] = await Promise.all([
        send({ ...a, path: register, data: first }),
        send({ ...b, path: register, data: second }),
      ])
      expect([left.status(), right.status()].sort((x, y) => x - y)).toEqual([
        200, 409,
      ])
      const [winner, loser, valid, invalid, conflict] =
        left.status() === 200
          ? ([a, b, first, second, right] as const)
          : ([b, a, second, first, left] as const)
      expect((await conflict.json()).code).toBe(
        independent ? "email_taken" : "already_linked",
      )
      expect(Boolean(conflict.headers()["set-cookie"])).toBe(false)
      expect(await session(winner.api)).toMatchObject({
        userId: winner.userId,
        state: "registered",
      })
      if (independent)
        expect(await session(loser.api)).toMatchObject({
          state: "anonymous",
          contextId: loser.contextId,
        })
      else await deny(loser.api)
      const fresh = signedOut(await profile())
      if (variant !== "identical")
        await check({
          ...fresh,
          path: login,
          data: { ...invalid, confirmLoss: false },
          status: 401,
          code: "invalid_credentials",
        })
      expect((await signIn(fresh, valid)).userId).toBe(winner.userId)
      expect(records(db)).toEqual(before)
    },
  )
}

test("FR-08 FR-16 AC-15 rollback on replacement session failure and retry", async ({
  request,
  db,
}) => {
  const a = await bootstrap(request),
    account = credentials()
  await project(a)
  const before = records(db)
  db.exec(
    "CREATE TRIGGER fail_rotation BEFORE INSERT ON Session BEGIN SELECT RAISE(ABORT,'fixture'); END",
  )
  try {
    await check({
      ...a,
      path: register,
      data: account,
      status: 503,
      code: "unavailable",
    })
  } finally {
    db.exec("DROP TRIGGER fail_rotation")
  }
  expect(await session(request)).toMatchObject({
    state: "anonymous",
    contextId: a.contextId,
  })
  expect(
    db
      .prepare("SELECT count(*) AS n FROM User WHERE emailKey=?")
      .get(account.email)?.n,
  ).toBe(0)
  expect(records(db)).toEqual(before)
  expect((await link(a, account)).userId).toBe(a.userId)
})

test("FR-08 FR-09 FR-16 AC-15b AC-17 recover with sign-in when replacement cookie is lost", async ({
  request,
  profile,
}) => {
  const a = await bootstrap(request),
    account = credentials(),
    p = await project(a)
  await link({ ...a, api: await profile(request) }, account)
  await deny(request)
  await check({
    api: request,
    path: "/api/auth/bootstrap",
    data: { explicit: false },
    status: 409,
    code: "choice_required",
  })
  expect((await signIn(signedOut(request), account)).userId).toBe(a.userId)
  expect(await check({ api: request, path: projects })).toEqual([p])
})
test("FR-09 FR-10 AC-16 AC-17 AC-19 SEC-02 independent login, logout replay and recovery", async ({
  request,
  profile,
}) => {
  const a = await bootstrap(request),
    account = credentials()
  await check({ ...a, path: logout, data: {}, status: 403 })
  const owner = await link(a, account),
    other = await profile()
  const view = await signIn(signedOut(other), account)
  expect(view.userId).toBe(owner.userId)
  const p = await project({ api: other, ...view })
  expect(await check({ ...owner, path: projects })).toEqual([p])
  const replay = await profile(request)
  await check({ ...owner, path: logout, data: {}, status: 204 })
  await deny(replay)
  await deny(request)
  expect(await session(request)).toEqual({
    state: "signed_out",
    reason: "logout",
  })
  expect(await check({ api: other, path: projects })).toEqual([p])
  const empty = await bootstrap(request, true)
  expect(await check({ ...empty, path: projects })).toEqual([])
  const recovered = await profile()
  expect((await signIn(signedOut(recovered), account)).userId).toBe(
    owner.userId,
  )
  expect(await check({ api: recovered, path: projects })).toEqual([p])
})

test("FR-09 FR-12 FR-15 AC-18 AC-27 AC-31 credentials, consent and stale forms on switch", async ({
  request,
  profile,
  db,
}) => {
  const account = credentials(),
    owner = await link(await bootstrap(await profile()), account)
  const a = await bootstrap(request),
    p = await project(a),
    q = await project(owner)
  const before = records(db),
    replay = await profile(request)
  const failures = []
  for (const candidate of [
    credentials(),
    { ...account, password: credentials().password },
    { ...account, password: account.password.trimStart() },
    { ...account, password: account.password.trimEnd() },
  ]) {
    failures.push(
      await check({
        ...a,
        path: login,
        data: { ...candidate, confirmLoss: true },
        status: 401,
        code: "invalid_credentials",
      }),
    )
    expect(await session(request)).toMatchObject({
      contextId: a.contextId,
      userId: a.userId,
    })
  }
  for (const error of failures) expect(error).toEqual(failures[0])
  await check({
    ...a,
    path: login,
    data: { ...account, confirmLoss: false },
    status: 409,
    code: "loss_confirmation_required",
  })
  expect(await check({ ...a, path: projects })).toEqual([p])
  const current = await signIn(a, account, true)
  expect(current.userId).toBe(owner.userId)
  expect(current.contextId).not.toBe(a.contextId)
  await deny(replay)
  await check({
    ...a,
    path: projects,
    data: { name: "stale" },
    status: 409,
    code: "context_changed",
  })
  expect(await check({ api: request, path: projects })).toEqual([q])
  expect(records(db)).toEqual(before)
})

test("FR-14 AC-26 SEC-02 corrupted issued cookie cannot access owned issues", async ({
  page,
  db,
}) => {
  const user = await bootstrap(page.request)
  const p = await project(user),
    i = await issue(user, p.id)
  const before = records(db)
  const [cookie] = await page.context().cookies()
  if (!cookie) throw new Error("Expected an issued session cookie")
  await page.context().addCookies([{ ...cookie, value: cookie.value + "x" }])
  const path = issues(p.id)
  await check({ ...user, path, status: 401, code: "session_required" })
  await check({
    ...user,
    path: path + "/" + i.id,
    method: "PATCH",
    data: { revision: 0, assignee: "denied" },
    status: 401,
    code: "session_required",
  })
  expect(records(db)).toEqual(before)
})

test("FR-07 AC-11 AC-12 SEC-01 dots and tags remain distinct with independently salted hashes", async ({
  request,
  profile,
  db,
}) => {
  const account = credentials()
  const emails = [
    account.email,
    account.email.replace(".test+", "test+"),
    account.email.replace(/\+[^@]+/, "+" + crypto.randomUUID()),
  ]
  const hashes = new Set<string>()
  for (const email of emails) {
    const user = await link(
      await bootstrap(hashes.size ? await profile() : request),
      { ...account, email },
    )
    const hash = db
      .prepare("SELECT passwordHash FROM User WHERE id=?")
      .get(user.userId)?.passwordHash
    if (typeof hash !== "string")
      throw new Error("Expected stored password hash")
    expect(hash.startsWith("$argon2id$")).toBe(true)
    expect(hash.includes(account.password)).toBe(false)
    hashes.add(hash)
  }
  expect(hashes.size).toBe(emails.length)
})

test("FR-07 FR-09 FR-10 AC-11 AC-16 AC-19 SEC-04 reject cross-origin account changes", async ({
  request,
  profile,
  db,
}) => {
  const a = await bootstrap(request),
    account = credentials()
  const owner = await link(await bootstrap(await profile()), account)
  const before = records(db)
  for (const options of [
    { ...a, path: register, data: credentials() },
    { ...a, path: login, data: { ...account, confirmLoss: false } },
    { ...owner, path: logout, data: {} },
  ]) {
    await check({
      ...options,
      headers: { Origin: "https://example.test" },
      status: 403,
      code: "forbidden",
    })
    expect((await session(options.api)).contextId).toBe(options.contextId)
  }
  expect(records(db)).toEqual(before)
})
