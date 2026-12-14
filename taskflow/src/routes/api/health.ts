import { createFileRoute } from "@tanstack/react-router"
import { checkDatabase } from "../../server/db.server"
import { healthResponse } from "../../server/health"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () => healthResponse(checkDatabase),
    },
  },
})
