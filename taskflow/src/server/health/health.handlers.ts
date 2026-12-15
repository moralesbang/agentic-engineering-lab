import type { Health } from "../../contracts/health.contract"

export async function healthResponse(
  checkDatabase: () => Promise<void>,
): Promise<Response> {
  const headers = { "Cache-Control": "no-store" }
  try {
    await checkDatabase()
    return Response.json(
      { status: "ok", database: "connected" } satisfies Health,
      { headers },
    )
  } catch {
    return Response.json(
      { status: "unavailable", database: "unavailable" } satisfies Health,
      {
        status: 503,
        headers,
      },
    )
  }
}
