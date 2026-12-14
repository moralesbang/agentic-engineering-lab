import { PrismaLibSql } from "@prisma/adapter-libsql"
import { Prisma, PrismaClient } from "../generated/prisma/client"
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

const projectFields = { id: true, name: true, description: true, createdAt: true }

export function listProjects() {
  return database().project.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: projectFields,
  })
}

function nameKeyFor(name: string) {
  return name.trim().normalize("NFC").toLowerCase()
}

export async function createProject(name: string, description: string | null) {
  const nameKey = nameKeyFor(name)
  // Older rows may have duplicate names. SQLite lower() only handles ASCII.
  const legacy = await database().project.findMany({
    where: { nameKey: null },
    select: { name: true },
  })
  if (legacy.some((project) => nameKeyFor(project.name) === nameKey)) return null

  try {
    return await database().project.create({
      data: { name, nameKey, description, createdAt: new Date() },
      select: projectFields,
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null
    throw error
  }
}
