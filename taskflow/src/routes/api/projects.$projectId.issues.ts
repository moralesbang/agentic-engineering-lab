import { createFileRoute } from "@tanstack/react-router"
import {
  createIssueResponse,
  listIssuesResponse,
} from "../../server/issues/issues.handlers"
import {
  createIssue,
  listIssues,
} from "../../server/issues/issues.repository.server"
export const Route = createFileRoute("/api/projects/$projectId/issues")({
  server: {
    handlers: {
      GET: ({ params }) => listIssuesResponse({ ...params, list: listIssues }),
      POST: ({ params, request }) =>
        createIssueResponse({ ...params, request, create: createIssue }),
    },
  },
})
