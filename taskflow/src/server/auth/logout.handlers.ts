import { database } from "../db/client.server"
import { configuredOrigin, policy, accountBody } from "./request.server"
import { failure } from "./errors.server"
import { setIdentity } from "./cookies.server"
import { inspect } from "./session.repository.server"
import type { revoke } from "./logout.repository.server"
export async function logoutResponse({
  request,
  end,
}: {
  request: Request
  end: typeof revoke
}) {
  try {
    const current = await inspect({ request, tx: database() })
    if (current.state !== "active") return failure("session_required")
    const { contextId, absoluteExpiresAt } = current.row
    const status = policy({ request, context: contextId })
    if (!absoluteExpiresAt || status === 403) return failure("forbidden")
    if (status === 415) return failure("unsupported_media")
    if (!(await accountBody({ request, keys: [] })))
      return failure("invalid_fields")
    if (status === 409) return failure("context_changed")
    await end({ request, contextId })
    const response = new Response(null, { status: 204 })
    setIdentity({
      headers: response.headers,
      origin: configuredOrigin(),
      previous: contextId,
    })
    return response
  } catch (error) {
    return error instanceof Response ? error : failure("unavailable")
  }
}
