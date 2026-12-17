import { createFileRoute } from "@tanstack/react-router"
import { logoutResponse } from "../../server/auth/logout.handlers"
import { revoke } from "../../server/auth/logout.repository.server"
export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      POST: ({ request }) => logoutResponse({ request, end: revoke }),
    },
  },
})
