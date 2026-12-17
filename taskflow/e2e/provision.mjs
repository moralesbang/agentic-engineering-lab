// Loaded only by Playwright's Vite process. Keep keys out of reporter config.
import { randomBytes } from "node:crypto"
import { basename } from "node:path"

if (
  !process.env.TASKFLOW_E2E_DB ||
  process.env.TASKFLOW_E2E_DB !== process.env.TASKFLOW_DB ||
  basename(process.env.TASKFLOW_DB) !== "smoke.db"
) {
  throw new Error("Missing disposable browser database")
}
process.env.TASKFLOW_ATTEMPT_KEY = randomBytes(32).toString("base64")
