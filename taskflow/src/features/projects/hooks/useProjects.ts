import { useQuery } from "@tanstack/react-query"
import { loadProjects } from "../projects.api"
import { queryKeys } from "../../../queryKeys"

export function useProjects() {
  return useQuery({
    queryKey: queryKeys.projects.list(),
    queryFn: ({ signal }) => loadProjects(signal),
    retry: false,
  })
}
