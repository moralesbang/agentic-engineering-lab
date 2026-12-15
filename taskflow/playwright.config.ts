import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:4173"

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL },
  webServer: {
    command:
      "bun run setup && bun run dev --port 4173 --strictPort --bypass-lock",
    url: baseURL,
    env: { TASKFLOW_DB: "./smoke.db" },
    reuseExistingServer: false,
  },
})
