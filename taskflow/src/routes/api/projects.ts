import { createFileRoute } from "@tanstack/react-router"
import {
  createProject,
  listProjects,
} from "../../server/projects/projects.repository.server"
import {
  createProjectResponse,
  listProjectsResponse,
} from "../../server/projects/projects.handlers"

export const Route = createFileRoute("/api/projects")({
  server: {
    handlers: {
      GET: () => listProjectsResponse(listProjects),
      POST: ({ request }) => createProjectResponse(request, createProject),
    },
  },
})
