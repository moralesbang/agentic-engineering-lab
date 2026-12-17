import { privateRequest } from "../../shared/utils/private-request.utils"
import type { Project, ProjectInput } from "../../contracts/projects.contract"

export async function loadProjects({
  signal,
  contextId,
  activity,
}: {
  signal: AbortSignal
  contextId: string
  activity: boolean
}): Promise<Project[]> {
  const response = await privateRequest({
    url: "/api/projects",
    contextId,
    activity,
    options: { signal },
  })
  if (!response.ok) throw new Error("Could not load projects.")
  return response.json()
}

export class DuplicateNameError extends Error {}

export async function createProject({
  input,
  contextId,
}: {
  input: ProjectInput
  contextId: string
}): Promise<Project> {
  const response = await privateRequest({
    url: "/api/projects",
    contextId,
    options: {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
  })
  if (response.status === 409) throw new DuplicateNameError()
  if (response.status !== 201) throw new Error("Could not create project.")
  return response.json()
}
