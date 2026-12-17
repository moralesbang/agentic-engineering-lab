import { write, type Tx } from "../db/transaction.server"
import { inspect } from "./session.repository.server"
import { guard } from "./activity.server"
import { configuredOrigin, foreground, policy } from "./request.server"
import { failure } from "./errors.server"
import { sessionCookie } from "./cookies.server"
import { database } from "../db/client.server"

export type Caller = { tx: Tx; userId: string }
const actions = {
  listProjects: "GET",
  createProject: "POST",
  listIssues: "GET",
  createIssue: "POST",
  updateIssue: "PATCH",
}
export async function authorize({
  request,
  action,
  run,
}: {
  request: Request
  action: keyof typeof actions
  run: (input: { scope: () => Caller; request: Request }) => Promise<Response>
}) {
  try {
    if ((await inspect({ tx: database(), request })).state !== "active")
      return failure("session_required")
    const status = policy({ request })
    if (
      !Object.hasOwn(actions, action) ||
      actions[action] !== request.method ||
      status === 403
    )
      return failure("forbidden")
    if (status === 415) return failure("unsupported_media")
    const buffered =
      request.method === "GET"
        ? request
        : new Request(request.url, {
            method: request.method,
            headers: request.headers,
            body: await request.text(),
          })
    return await write({
      operation: async (tx) => {
        const current = await inspect({ tx, request })
        if (current.state !== "active") throw failure("session_required")
        const { row, value } = current
        // Handlers call scope only after strict input validation, before touching a target.
        const scope = () => {
          if (policy({ request, context: row.contextId }) !== 200)
            throw failure("context_changed")
          return { tx, userId: row.userId }
        }
        const response = await run({ request: buffered, scope })
        if (!response.ok) throw response
        const renew = foreground({ request })
        if (!(await guard({ tx, row, context: row.contextId, renew })))
          throw failure("session_required")
        if (renew && !row.absoluteExpiresAt)
          response.headers.append(
            "Set-Cookie",
            sessionCookie({
              origin: configuredOrigin(),
              contextId: row.contextId,
              value,
            }),
          )
        return response
      },
    })
  } catch (error) {
    return error instanceof Response && error.status !== 503
      ? error
      : failure("unavailable")
  }
}
