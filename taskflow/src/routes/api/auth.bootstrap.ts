import { createFileRoute } from "@tanstack/react-router"
import { getRequestIP } from "@tanstack/react-start/server"
import { bootstrapResponse } from "../../server/auth/session.handlers"
import { bootstrap } from "../../server/auth/bootstrap.repository.server"
export const Route = createFileRoute("/api/auth/bootstrap")({
  server: {
    handlers: {
      POST: ({ request }) =>
        bootstrapResponse({ request, peer: getRequestIP(), create: bootstrap }),
    },
  },
})
