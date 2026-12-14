import { createFileRoute } from "@tanstack/react-router"
import { HealthPage } from "../components/HealthPage"

export const Route = createFileRoute("/health")({
  head: () => ({ meta: [{ title: "Application health · TaskFlow" }] }),
  component: HealthPage,
})
