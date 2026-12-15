import { createFileRoute } from "@tanstack/react-router"
import { ProjectIssuesPage } from "../pages/ProjectIssuesPage"
export const Route = createFileRoute("/projects/$projectId/issues")({
  component: ProjectIssuesPage,
})
