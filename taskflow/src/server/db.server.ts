import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../generated/prisma/client"
import { databaseUrl } from "./database-url"

const cache = globalThis as typeof globalThis & { taskflowDb?: PrismaClient }

function database() {
  return (cache.taskflowDb ??= new PrismaClient({
    adapter: new PrismaLibSql({ url: databaseUrl() }),
  }))
}

export async function checkDatabase() {
  // Reading the table also verifies that the initial migration ran.
  await database().project.findFirst({ select: { id: true } })
}
