import { expect } from "@playwright/test"
import { test, bootstrap, check, credentials } from "./auth.fixture"
test("malformed unicode and a blocked password", async ({ request }) => {
  const owner = await bootstrap(request)
  for (const password of ["\ud800" + credentials().password, "a".repeat(24)]) {
    const error = await check<{ fields: { password: string } }>({
      ...owner,
      path: "/api/auth/link",
      data: { ...credentials(), password },
      status: 400,
      code: "invalid_fields",
    })
    expect(error.fields.password).toMatch(/./)
  }
})
