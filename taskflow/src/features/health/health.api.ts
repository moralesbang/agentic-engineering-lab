import type { Health } from "../../contracts/health.contract"
import type { Check } from "./health.types"

async function probe(signal: AbortSignal): Promise<Check["state"]> {
  const response = await fetch("/api/health", {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  })
  const body: Health | null = await response.json().catch(() => null)
  if (
    response.status === 200 &&
    body?.status === "ok" &&
    body.database === "connected"
  ) {
    return "healthy"
  }
  if (
    response.status === 503 &&
    body?.status === "unavailable" &&
    body.database === "unavailable"
  ) {
    return "database"
  }
  return "invalid"
}

export async function runCheck(signal: AbortSignal): Promise<Check> {
  const start = performance.now()
  const state = await probe(signal).catch(() => "unreachable" as const)
  return {
    state,
    time: Date.now(),
    duration: Math.round(performance.now() - start),
  }
}
