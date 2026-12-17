import { createHmac } from "node:crypto"
import { write } from "../db/transaction.server"
import type { database } from "../db/client.server"

type Action = "bootstrap" | "link" | "sign-in"
function instanceKey() {
  const encoded = process.env.TASKFLOW_ATTEMPT_KEY ?? ""
  const key = Buffer.from(encoded, "base64")
  if (key.length !== 32 || key.toString("base64") !== encoded)
    throw new Error("Attempt key unavailable")
  return key
}
export async function admit({
  client,
  action,
  scope,
  peer,
  key = instanceKey(),
  now = () => new Date(),
}: {
  client?: ReturnType<typeof database>
  action: Action
  scope: string
  peer: string
  key?: Buffer
  now?: () => Date
}) {
  if (key.length !== 32) throw new Error("Attempt key unavailable")
  const budget = (
    name: string,
    value: string,
    limit: number,
    seconds: number,
  ) => ({
    budget: name,
    scopeDigest: createHmac("sha256", key)
      .update(name + "\0" + value)
      .digest(),
    limit,
    seconds,
  })
  const rules =
    action === "bootstrap"
      ? [budget(action, peer, 20, 3600)]
      : [
          action === "link"
            ? budget(action, scope, 5, 900)
            : budget(action, scope.trim().toLowerCase(), 10, 900),
          budget("combined", peer, 60, 900),
        ]
  return write({
    client,
    operation: async (tx) => {
      const occurredAt = now()
      let wait = 0
      for (const { budget, scopeDigest, limit, seconds } of rules) {
        const cutoff = new Date(occurredAt.getTime() - seconds * 1000)
        await tx.attempt.deleteMany({
          where: { budget, occurredAt: { lte: cutoff } },
        })
        const events = await tx.attempt.findMany({
          where: { budget, scopeDigest, occurredAt: { lte: occurredAt } },
          orderBy: { occurredAt: "asc" },
          select: { occurredAt: true },
        })
        if (events.length >= limit)
          wait = Math.max(
            wait,
            Math.ceil(
              (events[events.length - limit]!.occurredAt.getTime() -
                cutoff.getTime()) /
                1000,
            ),
          )
      }
      if (!wait)
        await tx.attempt.createMany({
          data: rules.map(({ budget, scopeDigest }) => ({
            budget,
            scopeDigest,
            occurredAt,
          })),
        })
      return wait
    },
  })
}
