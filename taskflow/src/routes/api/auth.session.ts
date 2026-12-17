import { createFileRoute } from "@tanstack/react-router"
import { sessionResponse } from "../../server/auth/session.handlers"
import { database } from "../../server/db/client.server"
export const Route = createFileRoute("/api/auth/session")({
  server: {
    handlers: {
      GET: ({ request }) =>
        database().$transaction((tx) => sessionResponse({ request, tx })),
    },
  },
})
