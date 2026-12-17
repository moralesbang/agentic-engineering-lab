import { setTimeout as delay } from "node:timers/promises"
import type { Prisma } from "../../generated/prisma/client"
import { database } from "./client.server"

export type Tx = Prisma.TransactionClient

function contention(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const code = "code" in error ? error.code : ""
  return (
    code === "SQLITE_BUSY" ||
    code === "P2034" ||
    /SQLITE_BUSY|database is locked/.test(error.message) ||
    contention(error.cause)
  )
}

export async function transaction<T, R>({
  client,
  operation,
  acquire,
}: {
  client: { $transaction: (run: (tx: T) => Promise<R>) => Promise<R> }
  operation: (tx: T) => Promise<R>
  acquire?: (tx: T) => Promise<void>
}): Promise<R> {
  for (let attempt = 0; attempt < 4; attempt++) {
    let started = false
    try {
      return await client.$transaction(async (tx) => {
        await acquire?.(tx)
        started = true
        return operation(tx)
      })
    } catch (error) {
      // The adapter may hide rollback failures. Only retry before any application write.
      if (started || !contention(error)) throw error
      if (attempt < 3) await delay(10 * 2 ** attempt)
    }
  }
  throw Object.assign(new Error("Database unavailable"), { status: 503 })
}

export function write<R>({
  client = database(),
  operation,
}: {
  client?: ReturnType<typeof database>
  operation: (tx: Tx) => Promise<R>
}) {
  return transaction<Tx, R>({
    client,
    operation,
    acquire: async (tx) => {
      // Upgrade the deferred libSQL transaction before reads or sampling the clock.
      await tx.$executeRaw`DELETE FROM Attempt WHERE 0`
    },
  })
}
