export function configuredOrigin() {
  return (
    process.env.TASKFLOW_ORIGIN ??
    "http://127.0.0.1:" + (process.env.NITRO_PORT || process.env.PORT || "3000")
  )
}
export function peerAddress({
  peer,
  request,
}: {
  peer?: string
  request?: Request
}) {
  const transport = request as
    | (Request & {
        runtime?: {
          bun?: {
            server: { requestIP: (r: Request) => { address: string } | null }
          }
        }
      })
    | undefined
  const address =
    transport?.runtime?.bun?.server.requestIP(transport)?.address ?? peer
  if (address !== "127.0.0.1") throw new Error("Loopback peer required")
  return address
}
export function foreground({ request }: { request: Request }) {
  const headers = request.headers
  return (
    headers.get("x-taskflow-activity") === "user" &&
    headers.get("sec-fetch-site") === "same-origin" &&
    headers.get("x-taskflow-request") === "1" &&
    !headers.has("purpose") &&
    !headers.has("sec-purpose")
  )
}
export function policy({
  request,
  origin = configuredOrigin(),
  context,
}: {
  request: Request
  origin?: string
  context?: string
}) {
  const url = new URL(origin)
  const headers = request.headers
  const changing = request.method !== "GET"
  const source = headers.get("origin")
  const site = headers.get("sec-fetch-site")
  if (
    (url.protocol !== "https:" &&
      (url.protocol !== "http:" || url.hostname !== "127.0.0.1")) ||
    headers.get("host") !== url.host ||
    (source !== null && source !== origin) ||
    (site !== null && site !== "same-origin") ||
    (changing &&
      (source !== origin || headers.get("x-taskflow-request") !== "1"))
  )
    return 403
  if (
    changing &&
    headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !==
      "application/json"
  )
    return 415
  if (
    context !== undefined &&
    (changing || headers.has("x-taskflow-context")) &&
    headers.get("x-taskflow-context") !== context
  )
    return 409
  return 200
}

export async function accountBody({
  request,
  keys,
}: {
  request: Request
  keys: string[]
}) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let text = "",
    bytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.length
      if (bytes > 8192) {
        void reader.cancel()
        return null
      }
      text += decoder.decode(value, { stream: true })
    }
    const body = JSON.parse(text + decoder.decode())
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== keys.length ||
      keys.some((key) => !Object.hasOwn(body, key))
    )
      return null
    return body
  } catch {
    return null
  }
}
