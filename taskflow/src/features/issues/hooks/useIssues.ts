import { useActivity } from "../../../shared/hooks/useActivity"
import { useIdentity } from "../../../shared/hooks/useIdentity"
import { useQuery } from "@tanstack/react-query"
import { fetchIssues, IssueRequestError } from "../issues.api"
import { queryKeys } from "../../../queryKeys"

export function useIssues({ projectId }: { projectId: string }) {
  const { consume, mark } = useActivity()
  const { userId, contextId } = useIdentity()
  const query = useQuery({
    queryKey: queryKeys.issues.list({ projectId, userId, contextId }),
    queryFn: ({ signal }) => {
      const activity = consume()
      return fetchIssues({ projectId, signal, contextId, activity })
    },
    retry: false,
    enabled: typeof window !== "undefined",
  })
  return {
    ...query,
    refetch: () => {
      mark()
      return query.refetch()
    },
    missing:
      query.error instanceof IssueRequestError && query.error.status === 404,
  }
}
