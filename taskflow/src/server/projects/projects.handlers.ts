import type { Project } from "../../contracts/projects.contract"

type StoredProject = Omit<Project, "createdAt"> & { createdAt: Date }

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

export async function listProjectsResponse(
  list: () => Promise<StoredProject[]>,
) {
  try {
    return json(await list(), 200)
  } catch (error) {
    if (error instanceof Response) throw error
    return json({ error: "Could not load projects." }, 503)
  }
}

export async function createProjectResponse(
  request: Request,
  create: (
    name: string,
    description: string | null,
  ) => Promise<StoredProject | null>,
) {
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !==
    "application/json"
  ) {
    return json({ error: "Expected application/json." }, 415)
  }
  const body: unknown = await request.json().catch(() => null)
  if (
    !body ||
    typeof body !== "object" ||
    Object.keys(body).some((key) => key !== "name" && key !== "description") ||
    !("name" in body) ||
    typeof body.name !== "string" ||
    !body.name.trim()
  ) {
    return json({ error: "Enter a project name." }, 400)
  }
  const description = "description" in body ? body.description : null
  if (description !== null && typeof description !== "string") {
    return json({ error: "Description must be text." }, 400)
  }
  try {
    const project = await create(body.name.trim(), description?.trim() || null)
    if (!project)
      return json({ error: "A project with this name already exists." }, 409)
    return json(project, 201)
  } catch (error) {
    if (error instanceof Response) throw error
    return json({ error: "Could not create project." }, 503)
  }
}
