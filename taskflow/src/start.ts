import { createMiddleware, createStart } from "@tanstack/react-start"

const privacy = createMiddleware().server(async ({ next }) => {
  try {
    const result = await next()
    const response = new Response(result.response.body, result.response)
    response.headers.set("Cache-Control", "no-store")
    response.headers.delete("access-control-allow-origin")
    response.headers.delete("access-control-allow-credentials")
    return response
  } catch {
    return Response.json(
      { error: "Service unavailable.", code: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  }
})
export const startInstance = createStart(() => ({
  requestMiddleware: [privacy],
}))
