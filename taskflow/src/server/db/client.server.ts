import { PrismaLibSql } from "@prisma/adapter-libsql"
import { PrismaClient } from "../../generated/prisma/client"
import { databaseUrl } from "./database-url"

const cache = globalThis as typeof globalThis & { taskflowDb?: PrismaClient }

export function database() {
  return (cache.taskflowDb ??= new PrismaClient({
    adapter: new PrismaLibSql({ url: databaseUrl() }),
  }))
}
