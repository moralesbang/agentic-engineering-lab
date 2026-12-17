import { createHash } from "node:crypto"
import { mkdtempSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173"

// Workers inherit the server's disposable file. Never reset a developer database.
if (!process.env.TEST_WORKER_INDEX) {
  const dir = mkdtempSync(join(tmpdir(), "taskflow-e2e-"))
  process.env.TASKFLOW_E2E_DB = join(dir, "smoke.db")
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(process.env.TASKFLOW_E2E_DB, "")
  const digest = (value: string) =>
    createHash("sha256").update(value).digest("hex")
  const list = digest("a".repeat(24)) + "\n"
  process.env.TASKFLOW_BLOCKLIST = join(dir, "blocked.sha256")
  process.env.TASKFLOW_BLOCKLIST_SHA256 = digest(list)
  writeFileSync(process.env.TASKFLOW_BLOCKLIST, list)
}

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL, trace: "off", video: "off", screenshot: "off" },
  webServer: {
    command:
      "bun run setup && node --import ./e2e/provision.mjs ./node_modules/vite/bin/vite.js dev --port 4173 --strictPort --bypass-lock",
    url: baseURL,
    env: {
      TASKFLOW_ORIGIN: baseURL,
      TASKFLOW_DB: process.env.TASKFLOW_E2E_DB!,
    },
    reuseExistingServer: false,
  },
})
