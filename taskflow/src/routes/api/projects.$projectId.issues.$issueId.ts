import { createFileRoute } from "@tanstack/react-router"
import { updateIssueResponse } from "../../server/issues/issues.handlers"
import { updateIssue } from "../../server/issues/issues.repository.server"
export const Route = createFileRoute(
  "/api/projects/$projectId/issues/$issueId",
)({
  server: {
    handlers: {
      PATCH: ({ params, request }) =>
        updateIssueResponse({ ...params, request, update: updateIssue }),
    },
  },
})
