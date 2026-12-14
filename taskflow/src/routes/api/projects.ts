import { createFileRoute } from "@tanstack/react-router"
import { createProject, listProjects } from "../../server/db.server"
import { createProjectResponse, listProjectsResponse } from "../../server/projects"

export const Route = createFileRoute("/api/projects")({
  server: {
    handlers: {
      GET: () => listProjectsResponse(listProjects),
      POST: ({ request }) => createProjectResponse(request, createProject),
    },
  },
})
