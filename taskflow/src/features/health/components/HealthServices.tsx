import { Database, Server } from "lucide-react"
import type { LatestCheckProps } from "./health.props"

export function HealthServices({ latest }: LatestCheckProps) {
  const state = latest.state
  const services = [
    {
      name: "Health API",
      id: "api",
      icon: Server,
      detail: "GET /api/health",
      label:
        state === "unreachable"
          ? "Unreachable"
          : state === "invalid"
            ? "Invalid response"
            : "Responding",
      status: state === "healthy" || state === "database" ? "ok" : "error",
    },
    {
      name: "SQLite",
      id: "database",
      icon: Database,
      detail: "Local project database",
      label:
        state === "healthy"
          ? "Connected"
          : state === "database"
            ? "Unavailable"
            : "Unknown",
      status:
        state === "healthy" ? "ok" : state === "database" ? "error" : "unknown",
    },
  ]

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <h2 className="px-5 py-4 font-semibold sm:px-7">Services</h2>
      {services.map(({ id, name, icon: Icon, detail, label, status }) => (
        <div
          key={id}
          data-testid={id}
          data-state={status}
          className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-5 sm:px-7"
        >
          <div className="flex items-center gap-4">
            <span className="hidden rounded-xl bg-slate-100 p-2.5 text-slate-600 sm:block">
              <Icon size={20} />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{name}</h3>
              <p className="mt-1 text-xs text-slate-500">{detail}</p>
            </div>
          </div>
          <span
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
              status === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : status === "unknown"
                  ? "bg-slate-100 text-slate-600"
                  : "bg-amber-50 text-amber-900"
            }`}
          >
            <span className="size-1.5 shrink-0 rounded-full bg-current" />
            {label}
          </span>
        </div>
      ))}
    </section>
  )
}
