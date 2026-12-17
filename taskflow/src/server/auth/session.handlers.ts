import { limited } from "./limits.server"
import type { SessionView } from "../../contracts/auth.contract"
import type { Tx } from "../db/transaction.server"
import type { Session } from "../../generated/prisma/client"
import { deadline } from "./activity.server"
import { failure } from "./errors.server"
import { inspect } from "./session.repository.server"
import { configuredOrigin, policy } from "./request.server"
import { setIdentity } from "./cookies.server"
import type { bootstrap } from "./bootstrap.repository.server"

export async function view({
  tx,
  row,
}: {
  tx: Tx
  row: Session
}): Promise<SessionView> {
  const { emailKey, memberships } = await tx.user.findUniqueOrThrow({
    where: { id: row.userId },
    select: {
      emailKey: true,
      memberships: { take: 1, select: { projectId: true } },
    },
  })
  const base = {
    userId: row.userId,
    contextId: row.contextId,
    expiresAt: new Date(deadline({ row })).toISOString(),
    hasSavedWork: memberships.length > 0,
  }
  return emailKey
    ? { ...base, state: "registered", email: emailKey }
    : { ...base, state: "anonymous" }
}

export async function sessionResponse({
  request,
  tx,
}: {
  request: Request
  tx: Tx
}) {
  if (policy({ request }) !== 200) return failure("forbidden")
  const result = await inspect({ request, tx })
  const body: SessionView =
    result.state === "active"
      ? await view({ tx, row: result.row })
      : {
          state: "signed_out",
          reason: result.state === "linked" ? "invalid" : result.state,
        }
  return Response.json(body)
}
export function issuedResponse({
  body,
  cookie,
  previous,
  status = 200,
}: {
  body: SessionView
  cookie?: string
  previous?: string
  status?: number
}) {
  const response = Response.json(body, { status })
  if (cookie)
    setIdentity({
      headers: response.headers,
      origin: configuredOrigin(),
      previous,
      cookie,
    })
  return response
}
export async function bootstrapResponse({
  request,
  peer,
  create,
}: {
  request: Request
  peer?: string
  create: typeof bootstrap
}) {
  const status = policy({ request })
  if (status !== 200)
    return failure(status === 415 ? "unsupported_media" : "forbidden")
  const input = await request.json().catch(() => null)
  if (typeof input?.explicit !== "boolean" || Object.keys(input).length !== 1)
    return failure("invalid_fields")
  try {
    const result = await create({ request, peer, explicit: input.explicit })
    if ("wait" in result && result.wait !== undefined)
      return limited({ wait: result.wait })
    return issuedResponse(result)
  } catch (error) {
    return error instanceof Response ? error : failure("unavailable")
  }
}
