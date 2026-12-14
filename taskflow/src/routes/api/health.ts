import { createFileRoute } from "@tanstack/react-router"
import { checkDatabase } from "../../server/health/health.repository.server"
import { healthResponse } from "../../server/health/health.handlers"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () => healthResponse(checkDatabase),
    },
  },
})
