import { expect, test } from "vitest"
import { queryKeys } from "../queryKeys"
test("issue keys separate generations of one user", () => {
  const base = { projectId: "a", userId: "b" }
  expect(queryKeys.issues.list({ ...base, contextId: "one" })).not.toEqual(
    queryKeys.issues.list({ ...base, contextId: "two" }),
  )
})
