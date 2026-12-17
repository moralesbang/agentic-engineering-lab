import { createFileRoute } from "@tanstack/react-router"
import { getRequestIP } from "@tanstack/react-start/server"
import { signInResponse } from "../../server/auth/sign-in.handlers"
import { authenticate } from "../../server/auth/sign-in.repository.server"
export const Route = createFileRoute("/api/auth/sign-in")({
  server: {
    handlers: {
      POST: ({ request }) =>
        signInResponse({ request, peer: getRequestIP(), login: authenticate }),
    },
  },
})
