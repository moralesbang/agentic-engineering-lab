import { mkdtempSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173"

// Workers inherit the server's disposable file. Never reset a developer database.
if (!process.env.TEST_WORKER_INDEX) {
  const dir = mkdtempSync(join(tmpdir(), "taskflow-e2e-"))
  process.env.TASKFLOW_E2E_DB = join(dir, "smoke.db")
  writeFileSync(process.env.TASKFLOW_E2E_DB, "")
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }))
}

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL, trace: "off", video: "off", screenshot: "off" },
  webServer: {
    command:
      "bun run setup && bun run dev --port 4173 --strictPort --bypass-lock",
    url: baseURL,
    env: { TASKFLOW_DB: process.env.TASKFLOW_E2E_DB! },
    reuseExistingServer: false,
  },
})
