import { useQuery } from "@tanstack/react-query"
import { fetchIssues, IssueRequestError } from "../issues.api"
import { queryKeys } from "../../../queryKeys"

export function useIssues({ projectId }: { projectId: string }) {
  const query = useQuery({
    queryKey: queryKeys.issues.list({ projectId }),
    queryFn: ({ signal }) => fetchIssues({ projectId, signal }),
    retry: false,
    enabled: typeof window !== "undefined",
  })
  return {
    ...query,
    missing:
      query.error instanceof IssueRequestError && query.error.status === 404,
  }
}
