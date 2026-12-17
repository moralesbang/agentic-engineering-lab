import { limited } from "./limits.server"
import { validate, emailKeyFor } from "../../shared/utils/credentials.utils"
import { database } from "../db/client.server"
import { accountBody, peerAddress, policy } from "./request.server"
import { failure } from "./errors.server"
import { inspect } from "./session.repository.server"
import { issuedResponse } from "./session.handlers"
import { admit } from "./attempts.repository.server"
import type { authenticate } from "./sign-in.repository.server"

export async function signInResponse({
  request,
  peer,
  login,
}: {
  request: Request
  peer?: string
  login: typeof authenticate
}) {
  try {
    const status = policy({ request })
    if (status !== 200)
      return failure(status === 415 ? "unsupported_media" : "forbidden")
    const body = await accountBody({
      request,
      keys: ["email", "password", "confirmLoss"],
    })
    if (
      !body ||
      typeof body.confirmLoss !== "boolean" ||
      Object.keys(validate(body)).length
    )
      return failure("invalid_fields")
    const current = await inspect({ tx: database(), request })
    const row = current.state === "active" ? current.row : undefined
    if (policy({ request, context: row?.contextId ?? "signed-out" }) !== 200)
      return failure("context_changed")
    if (row?.absoluteExpiresAt) return failure("forbidden")
    const emailKey = emailKeyFor(body)
    const wait = await admit({
      action: "sign-in",
      scope: emailKey,
      peer: peerAddress({ peer, request }),
    })
    if (wait) return limited({ wait })
    const result = await login({
      emailKey,
      password: body.password,
      confirmLoss: body.confirmLoss,
      row,
    })
    return issuedResponse({ ...result, previous: current.row?.contextId })
  } catch (error) {
    return error instanceof Response ? error : failure("unavailable")
  }
}
