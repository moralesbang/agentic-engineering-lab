import { existsSync } from "node:fs"
import { databaseUrl } from "../src/server/db/database-url"
import { database } from "../src/server/db/client.server"
import { assign } from "../src/server/projects/legacy.repository.server"

async function main() {
  const args = process.argv.slice(2)
  if (args[0] === "--") args.shift()
  const [flag, userId, mode] = args
  if (
    args.length !== 3 ||
    flag !== "--user-id" ||
    !userId ||
    !/^[-a-zA-Z0-9_]+$/.test(userId) ||
    userId.startsWith("-") ||
    !["--check", "--apply"].includes(mode ?? "")
  ) {
    console.error("Expected --user-id ID followed by --check or --apply.")
    return 1
  }
  if (!existsSync(new URL(databaseUrl()))) throw new Error("Missing database")
  const { count, conflicts } = await assign({
    userId,
    apply: mode === "--apply",
  })
  console.log("Unassigned at preflight", count)
  if (conflicts.length) {
    console.error("Conflicting project IDs", JSON.stringify(conflicts))
    return 1
  }
  if (mode === "--apply") console.log("Assigned", count)
  return 0
}
try {
  process.exitCode = await main()
} catch {
  console.error(
    "Assignment unavailable. Check the database and registered recipient.",
  )
  process.exitCode = 1
} finally {
  await database().$disconnect()
}
