import { IdentityContext } from "../../../shared/hooks/useIdentity"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, expect, test, vi } from "vitest"
import { queryKeys } from "../../../queryKeys"
import { useSaveIssue } from "./useSaveIssue"
import type { Issue } from "../../../contracts/issues.contract"

afterEach(() => vi.unstubAllGlobals())

test("a late read cannot replace a saved revision or invalidate another project's list", async () => {
  const client = new QueryClient()
  const identity = { userId: "owner", contextId: "generation" }
  const projectId = "a"
  const key = queryKeys.issues.list({ ...identity, projectId })
  const other = queryKeys.issues.list({ ...identity, projectId: "b" })
  const original: Issue = {
    id: "1",
    projectId,
    title: "Issue",
    description: null,
    assignee: null,
    status: "todo",
    revision: 0,
    createdAt: new Date(0).toISOString(),
  }
  const saved = { ...original, assignee: "Ada", revision: 1 }
  client.setQueryData(key, [original])
  client.setQueryData(other, [])
  const pending = Promise.withResolvers<Issue[]>()
  const read = vi.fn<() => Promise<Issue[]>>().mockReturnValue(pending.promise)
  const oldRead = client
    .fetchQuery({ queryKey: key, queryFn: read })
    .catch(() => undefined)
  let mutate!: ReturnType<typeof useSaveIssue>["mutateAsync"]
  function Probe() {
    mutate = useSaveIssue({ projectId }).mutateAsync
    return null
  }
  renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <IdentityContext.Provider value={{ ...identity, isCurrent: () => true }}>
        <Probe />
      </IdentityContext.Provider>
    </QueryClientProvider>,
  )
  vi.stubGlobal("fetch", async () => Response.json(saved))
  await mutate({ issueId: "1", input: { revision: 0, assignee: "Ada" } })
  pending.resolve([original])
  await oldRead
  expect(client.getQueryData(key)).toEqual([saved])
  expect(client.getQueryState(key)?.isInvalidated).toBe(true)
  expect(client.getQueryState(other)?.isInvalidated).toBe(false)
  expect(client.getQueryData(other)).toEqual([])
  client.clear()
})
