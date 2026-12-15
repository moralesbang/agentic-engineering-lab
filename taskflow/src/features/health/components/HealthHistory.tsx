import { historyLimit } from "../health.constants"
import { formatTime } from "../../../shared/utils/date.utils"
import { range } from "../../../shared/utils/range.utils"
import { summaries } from "./health.labels"
import type { HistoryProps } from "./health.props"

export function HealthHistory({ checks }: HistoryProps) {
  const passed = checks.filter((check) => check.state === "healthy").length
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Recent checks</h2>
        <span className="text-sm text-slate-600 tabular-nums">
          {checks.length
            ? `${passed} of ${checks.length} passed`
            : "No results yet"}
        </span>
      </div>
      <ol
        data-passed={passed}
        aria-label="Check history, oldest to newest"
        className="mt-5 flex gap-1 sm:gap-1.5"
      >
        {range(historyLimit).map((i) => {
          const check = checks[i - (historyLimit - checks.length)]
          if (!check)
            return (
              <li
                aria-hidden="true"
                key={i}
                className="h-10 flex-1 rounded-sm bg-slate-100"
              />
            )
          const description = `${formatTime(check.time)} · ${summaries[check.state]} · ${check.duration} ms`
          return (
            <li
              key={i}
              data-state={check.state}
              title={description}
              className={`h-10 flex-1 rounded-sm ${check.state === "healthy" ? "bg-emerald-500" : "bg-amber-500"}`}
            >
              <span className="sr-only">{description}</span>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span>
          Up to {historyLimit} checks in this tab · Newest on the right
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" /> Passed
          <span className="ml-2 size-2 rounded-full bg-amber-500" /> Failed
        </span>
      </div>
    </section>
  )
}
