import { defineConfig } from "prisma/config"
import { databaseUrl } from "./src/server/db/database-url"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: databaseUrl() },
})
