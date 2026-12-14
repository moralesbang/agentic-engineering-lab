import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vitest"
import { queryKeys } from "../hooks/data/queryKeys"
import type { Check } from "../hooks/data/health.types"
import { HealthPage } from "./HealthPage"
import { Workspace } from "./Workspace"

function render(component: ReactNode, checks: Check[] = []) {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  const client = new QueryClient()
  if (checks.length) client.setQueryData(queryKeys.health.history(), checks)
  return renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <QueryClientProvider client={client}>{component}</QueryClientProvider>
    </RouterContextProvider>,
  )
}

test("renders the local workspace and links to health before the first check", () => {
  const html = render(<Workspace />)
  expect(html).toContain('data-testid="projects-skeleton"')
  expect(html).toContain('aria-busy="true"')
  expect(html).not.toContain('data-testid="empty-projects"')
  expect(html).toContain('href="/health"')
})

test("shows the latest duration and counts only completed checks", () => {
  const html = render(<HealthPage />, [
    { state: "healthy", time: 1000, duration: 15 },
    { state: "database", time: 2000, duration: 25 },
  ])
  expect(html).toContain('data-passed="1"')
  expect(html).toContain('<data value="25"')
})

test("leaves database status unknown if the API is unreachable", () => {
  const html = render(<HealthPage />, [{ state: "unreachable", time: 1000, duration: 5000 }])
  expect(html).toContain('data-state="unreachable"')
  expect(html).toContain('data-state="unknown"')
})
