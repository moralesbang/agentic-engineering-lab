import { expect, test } from "vitest"
import { WorkspacePage } from "./WorkspacePage"
import { renderPage } from "./renderPage.test-utils"

test("renders the local workspace and links to health before the first check", () => {
  const html = renderPage({ component: <WorkspacePage /> })
  expect(html).toContain('data-testid="projects-skeleton"')
  expect(html).toContain('aria-busy="true"')
  expect(html).not.toContain('data-testid="empty-projects"')
  expect(html).toContain('href="/health"')
})
