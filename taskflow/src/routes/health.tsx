import { createFileRoute } from "@tanstack/react-router"
import { HealthPage } from "../pages/HealthPage"

export const Route = createFileRoute("/health")({
  head: () => ({ meta: [{ title: "Application health · TaskFlow" }] }),
  component: HealthPage,
})
