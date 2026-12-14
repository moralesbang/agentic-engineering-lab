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
import { HealthPage } from "./HealthPage"
import type { Check } from "./useHealth"
import { Workspace } from "./Workspace"

function render(component: ReactNode, checks: Check[] = []) {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  const client = new QueryClient()
  if (checks.length) client.setQueryData(["health"], checks)
  return renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <QueryClientProvider client={client}>{component}</QueryClientProvider>
    </RouterContextProvider>,
  )
}

test("renders the local workspace and links to health before the first check", () => {
  const html = render(<Workspace />)
  expect(html).toContain("TaskFlow")
  expect(html).toContain("Local workspace")
  expect(html).toContain("No projects yet")
  expect(html).toContain("Checking…")
  expect(html).toContain('href="/health"')
})

test("shows only recorded checks and distinguishes a database error from an API outage", () => {
  const html = render(<HealthPage />, [
    { state: "healthy", time: 1000, duration: 15 },
    { state: "database", time: 2000, duration: 25 },
  ])
  expect(html).toContain("1 of 2 passed")
  expect(html).toContain("Database unavailable")
  expect(html).toContain("Responding")
  expect(html).toContain("25 ms")
})

test("leaves database status unknown if the API is unreachable", () => {
  const html = render(<HealthPage />, [{ state: "unreachable", time: 1000, duration: 5000 }])
  expect(html).toContain("Health API unreachable")
  expect(html).toContain("Unknown")
})
