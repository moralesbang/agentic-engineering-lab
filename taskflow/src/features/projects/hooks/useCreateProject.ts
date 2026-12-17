import { useIdentity } from "../../../shared/hooks/useIdentity"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Project } from "../../../contracts/projects.contract"
import { createProject, DuplicateNameError } from "../projects.api"
import type { UseCreateProjectOptions } from "../projects.types"
import { queryKeys } from "../../../queryKeys"

export function useCreateProject({ onCreate }: UseCreateProjectOptions) {
  const { userId, contextId, isCurrent } = useIdentity()
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: (
      input: import("../../../contracts/projects.contract").ProjectInput,
    ) => createProject({ input, contextId }),
    onSuccess: async (project) => {
      if (!isCurrent(contextId)) return
      onCreate()
      const queryKey = queryKeys.projects.list({ userId, contextId })
      await client.cancelQueries({ queryKey })
      if (!isCurrent(contextId)) return
      client.setQueryData<Project[]>(queryKey, (previous) =>
        previous
          ? [project, ...previous.filter((p) => p.id !== project.id)]
          : undefined,
      )
      await client.invalidateQueries({ queryKey })
    },
  })

  return {
    mutate: mutation.mutate,
    reset: mutation.reset,
    isPending: mutation.isPending,
    isError: mutation.isError,
    isDuplicateName: mutation.error instanceof DuplicateNameError,
  }
}
