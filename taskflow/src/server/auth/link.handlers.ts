import { limited } from "./limits.server"
import { validate, emailKeyFor } from "../../shared/utils/credentials.utils"
import { database } from "../db/client.server"
import { accountBody, peerAddress, policy } from "./request.server"
import { failure } from "./errors.server"
import { inspect } from "./session.repository.server"
import { issuedResponse } from "./session.handlers"
import { admit } from "./attempts.repository.server"
import { encode } from "./password.server"
import { blocked } from "./blocklist.server"
import type { register } from "./link.repository.server"

export async function linkResponse({
  request,
  peer,
  link,
}: {
  request: Request
  peer?: string
  link: typeof register
}) {
  try {
    const current = await inspect({ tx: database(), request })
    if (current.state !== "active" && current.state !== "linked")
      return failure("session_required")
    const status = policy({ request })
    if (status !== 200)
      return failure(status === 415 ? "unsupported_media" : "forbidden")
    if (current.state !== "active" || current.row.absoluteExpiresAt)
      return failure("already_linked")
    const body = await accountBody({ request, keys: ["email", "password"] })
    if (!body) return failure("invalid_fields")
    const fields = validate(body)
    if (Object.keys(fields).length) return failure("invalid_fields", fields)
    if (policy({ request, context: current.row.contextId }) !== 200)
      return failure("context_changed")
    const wait = await admit({
      action: "link",
      scope: current.row.userId,
      peer: peerAddress({ peer, request }),
    })
    if (wait) return limited({ wait })
    if (blocked(body))
      return failure("invalid_fields", {
        password: "Choose a less common password.",
      })
    const passwordHash = await encode(body)
    return issuedResponse(
      await link({
        row: current.row,
        emailKey: emailKeyFor(body),
        passwordHash,
      }),
    )
  } catch (error) {
    return error instanceof Response ? error : failure("unavailable")
  }
}
