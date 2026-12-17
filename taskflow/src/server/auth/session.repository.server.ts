import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import type { Session } from "../../generated/prisma/client"
import type { SignedOut } from "../../contracts/auth.contract"
import type { Tx } from "../db/transaction.server"
import { active, day } from "./activity.server"
import { sessionCookie, candidates } from "./cookies.server"
import { configuredOrigin } from "./request.server"

const digest = (secret: Uint8Array) =>
  createHash("sha256").update(secret).digest()
export function issueSession({
  origin = configuredOrigin(),
  userId,
  registered,
  now = new Date(),
}: {
  origin?: string
  userId: string
  registered: boolean
  now?: Date
}) {
  const secret = randomBytes(32)
  const row: Session = {
    id: randomBytes(24).toString("base64url"),
    userId,
    credentialDigest: new Uint8Array(digest(secret)),
    contextId: randomBytes(24).toString("base64url"),
    createdAt: now,
    lastActivityAt: now,
    absoluteExpiresAt: registered ? new Date(now.getTime() + 90 * day) : null,
    revokedAt: null,
    endReason: null,
  }
  return {
    row,
    cookie: sessionCookie({
      origin,
      contextId: row.contextId,
      value: row.id + "." + secret.toString("base64url"),
    }),
  }
}
export type Resolution =
  | { state: "active"; row: Session; value: string }
  | { state: SignedOut["reason"] | "linked"; row?: Session }
export async function resolveSession({
  origin = configuredOrigin(),
  cookie,
  now = new Date(),
  find,
}: {
  origin?: string
  cookie: string
  now?: Date
  find: (id: string) => Promise<Session | null | undefined>
}): Promise<Resolution> {
  const entries = candidates({ origin, cookie })
  if (!entries) return { state: "invalid" }
  const hint = entries.delete("logout")
  let result: Resolution = {
    state: hint ? "logout" : entries.size ? "invalid" : "fresh",
  }
  for (const [context, value] of entries) {
    if (!/^[\w-]{32}\.[\w-]{43}$/.test(value)) continue
    const secret = Buffer.from(value.slice(33), "base64url")
    if (secret.toString("base64url") !== value.slice(33)) continue
    const row = await find(value.slice(0, 32))
    if (
      !row ||
      row.contextId !== context ||
      row.credentialDigest.length !== 32 ||
      !timingSafeEqual(digest(secret), row.credentialDigest)
    )
      continue
    if (active({ row, now })) {
      if (result.state === "active") return { state: "invalid" }
      result = { state: "active", row, value }
    } else if (result.state !== "active" && !hint) {
      if (row.revokedAt)
        result = {
          state: row.endReason === "linked" ? "linked" : "invalid",
          row,
        }
      else
        result = {
          state: row.absoluteExpiresAt
            ? "registered_expired"
            : "anonymous_expired",
          row,
        }
    }
  }
  return result
}
export function inspect({ tx, request }: { tx: Tx; request: Request }) {
  return resolveSession({
    cookie: request.headers.get("cookie") ?? "",
    find: (id) => tx.session.findUnique({ where: { id } }),
  })
}
export async function mint({
  tx,
  userId,
  registered,
}: {
  tx: Tx
  userId: string
  registered: boolean
}) {
  const issued = issueSession({ userId, registered })
  await tx.session.create({ data: issued.row })
  return issued
}
