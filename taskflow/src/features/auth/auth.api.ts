import type { SessionView, AuthError } from "../../contracts/auth.contract"
export class AccountError extends Error {
  readonly retryAt: number
  constructor(
    readonly detail: AuthError,
    readonly wait: number,
  ) {
    super(detail.code)
    this.retryAt = Date.now() + wait * 1000
  }
}
export async function accountRequest({
  action,
  data,
  contextId,
}: {
  action: string
  data?: unknown
  contextId?: string
}): Promise<SessionView> {
  const response = await fetch("/api/auth/" + action, {
    method: data ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "X-TaskFlow-Request": "1",
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(contextId ? { "X-TaskFlow-Context": contextId } : {}),
    },
    body: JSON.stringify(data),
  })
  if (!response.ok)
    throw new AccountError(
      await response.json(),
      Number(response.headers.get("Retry-After")),
    )
  if (response.status === 204) return { state: "signed_out", reason: "logout" }
  return response.json()
}
export const inspectSession = () => accountRequest({ action: "session" })
