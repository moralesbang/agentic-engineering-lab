import { useIdentity } from "../../../shared/hooks/useIdentity"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { IssueRequestError, saveIssue, type IssueWrite } from "../issues.api"
import type { Issue } from "../../../contracts/issues.contract"
import { queryKeys } from "../../../queryKeys"

export function useSaveIssue({ projectId }: { projectId: string }) {
  const { userId, contextId, isCurrent } = useIdentity()
  const client = useQueryClient()
  const queryKey = queryKeys.issues.list({ projectId, userId, contextId })
  const mutation = useMutation({
    mutationFn: (change: IssueWrite) =>
      saveIssue({ projectId, contextId, ...change }),
    onSuccess: async (saved) => {
      await client.cancelQueries({ queryKey, exact: true })
      if (!isCurrent(contextId)) return
      client.setQueryData<Issue[]>(queryKey, (previous) => {
        if (!previous) return
        if (!previous.some((issue) => issue.id === saved.id))
          return [saved, ...previous]
        return previous.map((issue) =>
          issue.id === saved.id && saved.revision >= issue.revision
            ? saved
            : issue,
        )
      })
      await client.invalidateQueries({ queryKey, exact: true })
    },
    onError: async (error) => {
      if (!isCurrent(contextId)) return
      if (error instanceof IssueRequestError && error.status === 409) {
        await client.cancelQueries({ queryKey, exact: true })
        await client.invalidateQueries({ queryKey, exact: true })
      }
    },
  })
  return {
    ...mutation,
    conflict:
      mutation.error instanceof IssueRequestError &&
      mutation.error.status === 409,
  }
}
