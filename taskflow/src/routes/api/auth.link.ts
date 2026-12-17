import { createFileRoute } from "@tanstack/react-router"
import { getRequestIP } from "@tanstack/react-start/server"
import { linkResponse } from "../../server/auth/link.handlers"
import { register } from "../../server/auth/link.repository.server"
export const Route = createFileRoute("/api/auth/link")({
  server: {
    handlers: {
      POST: ({ request }) =>
        linkResponse({ request, peer: getRequestIP(), link: register }),
    },
  },
})
