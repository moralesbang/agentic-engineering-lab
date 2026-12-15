import { Activity, CircleAlert } from "lucide-react"
import { formatTime } from "../../../shared/utils/date.utils"
import { summaries } from "./health.labels"
import type { LatestCheckProps } from "./health.props"

export function HealthSummary({ latest }: LatestCheckProps) {
  const state = latest.state
  const healthy = state === "healthy"
  const Icon = healthy ? Activity : CircleAlert
  const tone = healthy
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : "border-amber-200 bg-amber-50 text-amber-900"

  return (
    <section
      className={`flex flex-wrap items-center justify-between gap-5 rounded-2xl border p-5 sm:p-7 ${tone}`}
    >
      <div className="flex items-center gap-4">
        <span className="rounded-full bg-white/80 p-3">
          <Icon size={26} />
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">
            <output data-state={state}>{summaries[state]}</output>
          </h2>
          <p className="mt-1 text-sm">
            Last checked at {formatTime(latest.time)}
          </p>
        </div>
      </div>
      <div className="flex items-baseline gap-2 pl-16 sm:block sm:pl-0 sm:text-right">
        <p className="text-sm">Check duration</p>
        <p className="text-lg font-semibold tabular-nums sm:text-xl">
          <data value={latest.duration}>{latest.duration} ms</data>
        </p>
      </div>
    </section>
  )
}
