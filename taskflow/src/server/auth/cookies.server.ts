import { createHash } from "node:crypto"
import { stringifySetCookie, parseCookie } from "cookie"

export function prefix(origin: string) {
  return (
    "tf_" + createHash("sha256").update(origin).digest("hex").slice(0, 16) + "_"
  )
}
export function sessionCookie({
  origin,
  contextId,
  value,
}: {
  origin: string
  contextId: string
  value: string
}) {
  return stringifySetCookie({
    name: prefix(origin) + contextId,
    value,
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(origin).protocol === "https:",
    path: "/",
    maxAge: value ? 395 * 86400 : 0,
  })
}
export function setIdentity({
  headers,
  origin,
  previous,
  cookie,
}: {
  headers: Headers
  origin: string
  previous?: string
  cookie?: string
}) {
  const add = (contextId: string, value: string) =>
    headers.append("Set-Cookie", sessionCookie({ origin, contextId, value }))
  if (previous) add(previous, "")
  add("logout", cookie ? "" : "1")
  if (cookie) headers.append("Set-Cookie", cookie)
}
export function candidates({
  origin,
  cookie,
}: {
  origin: string
  cookie: string
}) {
  const start = prefix(origin)
  const found = new Map<string, string>()
  for (const pair of cookie.split(";")) {
    const name = pair.split("=")[0]!.trim()
    if (!name.startsWith(start)) continue
    const context = name.slice(start.length)
    if (found.has(context) || found.size >= 12) return null
    found.set(
      context,
      parseCookie(pair, { decode: (value) => value })[name] ?? "",
    )
  }
  return found
}
