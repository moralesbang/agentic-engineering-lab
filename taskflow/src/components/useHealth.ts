import { useQuery } from "@tanstack/react-query"
import type { Health } from "../shared/health"

export type Check = {
  state: "healthy" | "database" | "unreachable" | "invalid"
  time: number
  duration: number
}

export const historyLimit = 30
export const intervalSeconds = 30

async function probe(signal: AbortSignal): Promise<Check["state"]> {
  const response = await fetch("/api/health", {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  })
  const body: Health | null = await response.json().catch(() => null)
  if (response.status === 200 && body?.status === "ok" && body.database === "connected") {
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
  return { state, time: Date.now(), duration: Math.round(performance.now() - start) }
}

export function useHealth() {
  const query = useQuery<Check[]>({
    queryKey: ["health"],
    queryFn: async ({ client, queryKey, signal }) => {
      const check = await runCheck(signal)
      const previous = client.getQueryData<Check[]>(queryKey) ?? []
      return [...previous, check].slice(-historyLimit)
    },
    networkMode: "always",
    staleTime: intervalSeconds * 1000,
    refetchInterval: intervalSeconds * 1000,
  })
  return { checks: query.data ?? [], latest: query.data?.at(-1), ...query }
}
