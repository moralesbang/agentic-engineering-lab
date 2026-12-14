import { useQuery } from "@tanstack/react-query"
import { historyLimit, intervalSeconds } from "../health.constants"
import { runCheck } from "../health.api"
import { queryKeys } from "../../../queryKeys"
import type { Check } from "../health.types"

export function useHealth() {
  const query = useQuery<Check[]>({
    queryKey: queryKeys.health.history(),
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
