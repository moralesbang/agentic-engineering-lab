import { useActivity } from "../../../shared/hooks/useActivity"
import { useIdentity } from "../../../shared/hooks/useIdentity"
import { useQuery } from "@tanstack/react-query"
import { loadProjects } from "../projects.api"
import { queryKeys } from "../../../queryKeys"

export function useProjects() {
  const { consume, mark } = useActivity()
  const { userId, contextId } = useIdentity()
  const query = useQuery({
    queryKey: queryKeys.projects.list({ userId, contextId }),
    queryFn: ({ signal }) => {
      const activity = consume()
      return loadProjects({ signal, contextId, activity })
    },
    retry: false,
  })
  return {
    ...query,
    refetch: () => {
      mark()
      return query.refetch()
    },
  }
}
