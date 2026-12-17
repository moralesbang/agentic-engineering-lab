import { authorize } from "../../server/auth/authorize.server"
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
      GET: ({ params, request }) =>
        authorize({
          request,
          action: "listIssues",
          run: ({ scope }) =>
            listIssuesResponse({
              ...params,
              list: (args) => listIssues({ ...scope(), ...args }),
            }),
        }),
      POST: ({ params, request }) =>
        authorize({
          request,
          action: "createIssue",
          run: ({ scope, request }) =>
            createIssueResponse({
              ...params,
              request,
              create: (args) => createIssue({ ...scope(), ...args }),
            }),
        }),
    },
  },
})
