import type { Project, ProjectInput } from "../../contracts/projects.contract"

export async function loadProjects(signal: AbortSignal): Promise<Project[]> {
  const response = await fetch("/api/projects", { signal })
  if (!response.ok) throw new Error("Could not load projects.")
  return response.json()
}

export class DuplicateNameError extends Error {}

export async function createProject(input: ProjectInput): Promise<Project> {
  const response = await fetch("/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (response.status === 409) throw new DuplicateNameError()
  if (response.status !== 201) throw new Error("Could not create project.")
  return response.json()
}
