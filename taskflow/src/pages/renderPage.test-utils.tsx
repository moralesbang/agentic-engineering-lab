import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { queryKeys } from "../queryKeys"
import type { Check } from "../features/health/health.types"

type RenderPageOptions = {
  component: ReactNode
  checks?: Check[]
}

export function renderPage({ component, checks = [] }: RenderPageOptions) {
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
