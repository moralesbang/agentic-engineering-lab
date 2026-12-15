import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Project } from "../../../contracts/projects.contract"
import { createProject, DuplicateNameError } from "../projects.api"
import type { UseCreateProjectOptions } from "../projects.types"
import { queryKeys } from "../../../queryKeys"

export function useCreateProject({ onCreate }: UseCreateProjectOptions) {
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      onCreate()
      const queryKey = queryKeys.projects.list()
      await client.cancelQueries({ queryKey })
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
