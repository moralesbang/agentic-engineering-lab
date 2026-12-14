import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Project } from "../../shared/projects"
import { createProject } from "./project.api"
import type { UseCreateProjectOptions } from "./project.types"
import { queryKeys } from "./queryKeys"

export function useCreateProject({ onCreate }: UseCreateProjectOptions) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      onCreate()
      const queryKey = queryKeys.projects.list()
      await client.cancelQueries({ queryKey })
      client.setQueryData<Project[]>(queryKey, (previous) =>
        previous ? [project, ...previous.filter((p) => p.id !== project.id)] : undefined,
      )
      await client.invalidateQueries({ queryKey })
    },
  })
}
