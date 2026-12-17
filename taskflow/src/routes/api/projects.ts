import { authorize } from "../../server/auth/authorize.server"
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
      GET: ({ request }) =>
        authorize({
          request,
          action: "listProjects",
          run: ({ scope }) => listProjectsResponse(() => listProjects(scope())),
        }),
      POST: ({ request }) =>
        authorize({
          request,
          action: "createProject",
          run: ({ scope, request }) =>
            createProjectResponse(request, (name, description) =>
              createProject({ ...scope(), name, description }),
            ),
        }),
    },
  },
})
