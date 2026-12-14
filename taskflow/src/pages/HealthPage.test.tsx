import { expect, test } from "vitest"
import { HealthPage } from "./HealthPage"
import { renderPage } from "./renderPage.test-utils"

test("shows the latest duration and counts only completed checks", () => {
  const html = renderPage({
    component: <HealthPage />,
    checks: [
      { state: "healthy", time: 1000, duration: 15 },
      { state: "database", time: 2000, duration: 25 },
    ],
  })
  expect(html).toContain('data-passed="1"')
  expect(html).toContain('<data value="25"')
})

test("leaves database status unknown if the API is unreachable", () => {
  const html = renderPage({
    component: <HealthPage />,
    checks: [{ state: "unreachable", time: 1000, duration: 5000 }],
  })
  expect(html).toContain('data-state="unreachable"')
  expect(html).toContain('data-state="unknown"')
})
