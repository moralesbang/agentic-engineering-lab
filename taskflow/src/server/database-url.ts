import { pathToFileURL } from "node:url"

// Use the same absolute local file for the Prisma CLI and the running server.
export function databaseUrl() {
  return pathToFileURL(process.env.TASKFLOW_DB || "./taskflow.db").href
}
