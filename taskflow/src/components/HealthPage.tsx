import { Link } from "@tanstack/react-router"
import { Activity, ArrowLeft, CircleAlert, Database, RefreshCw, Server } from "lucide-react"
import { Header } from "./Header"
import { type Check, historyLimit, intervalSeconds, useHealth } from "./useHealth"

const summaries = {
  healthy: "All systems operational",
  database: "Database unavailable",
  unreachable: "Health API unreachable",
  invalid: "Unexpected API response",
  pending: "Checking systems…",
}

function formatTime(time: number) {
  return new Date(time).toLocaleTimeString()
}

function Summary({ latest }: { latest?: Check }) {
  const state = latest?.state ?? "pending"
  const healthy = state === "healthy"
  const Icon = !latest || healthy ? Activity : CircleAlert
  const tone = !latest
    ? "border-slate-200 bg-white text-slate-600"
    : healthy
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
            <output>{summaries[state]}</output>
          </h2>
          <p className="mt-1 text-sm">
            {latest ? `Last checked at ${formatTime(latest.time)}` : "Waiting for the first check"}
          </p>
        </div>
      </div>
      <div className="flex items-baseline gap-2 pl-16 sm:block sm:pl-0 sm:text-right">
        <p className="text-sm">Check duration</p>
        <p className="text-lg font-semibold tabular-nums sm:text-xl">
          {latest ? `${latest.duration} ms` : "—"}
        </p>
      </div>
    </section>
  )
}

function Services({ latest }: { latest?: Check }) {
  const state = latest?.state
  const services = [
    {
      name: "Health API",
      icon: Server,
      detail: "GET /api/health",
      label: !state
        ? "Checking"
        : state === "unreachable"
          ? "Unreachable"
          : state === "invalid"
            ? "Invalid response"
            : "Responding",
      ok: state === "healthy" || state === "database",
    },
    {
      name: "SQLite",
      icon: Database,
      detail: "Local project database",
      label: !state
        ? "Checking"
        : state === "healthy"
          ? "Connected"
          : state === "database"
            ? "Unavailable"
            : "Unknown",
      ok: state === "healthy",
    },
  ]

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <h2 className="px-5 py-4 font-semibold sm:px-7">Services</h2>
      {services.map(({ name, icon: Icon, detail, label, ok }) => (
        <div
          key={name}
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
              ok
                ? "bg-emerald-50 text-emerald-800"
                : !state || label === "Unknown"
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

function History({ checks }: { checks: Check[] }) {
  const passed = checks.filter((check) => check.state === "healthy").length
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Recent checks</h2>
        <span className="text-sm text-slate-600 tabular-nums">
          {checks.length ? `${passed} of ${checks.length} passed` : "No results yet"}
        </span>
      </div>
      <ol aria-label="Check history, oldest to newest" className="mt-5 flex gap-1 sm:gap-1.5">
        {Array.from({ length: historyLimit }, (_, i) => {
          const check = checks[i - (historyLimit - checks.length)]
          if (!check)
            return <li aria-hidden="true" key={i} className="h-10 flex-1 rounded-sm bg-slate-100" />
          const description = `${formatTime(check.time)} · ${summaries[check.state]} · ${check.duration} ms`
          return (
            <li
              key={i}
              title={description}
              className={`h-10 flex-1 rounded-sm ${check.state === "healthy" ? "bg-emerald-500" : "bg-amber-500"}`}
            >
              <span className="sr-only">{description}</span>
            </li>
          )
        })}
      </ol>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
        <span>Up to {historyLimit} checks in this tab · Newest on the right</span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" /> Passed
          <span className="ml-2 size-2 rounded-full bg-amber-500" /> Failed
        </span>
      </div>
    </section>
  )
}

export function HealthPage() {
  const { checks, latest, isFetching, refetch } = useHealth()
  return (
    <>
      <Header>
        <Link
          to="/"
          className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-700"
        >
          <ArrowLeft size={16} /> Projects
        </Link>
      </Header>
      <main className="mx-auto max-w-5xl space-y-5 px-5 py-9 sm:px-10 sm:py-12">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Application health</h1>
            <p className="mt-2 text-sm text-slate-500">
              Local workspace · Checks every {intervalSeconds} seconds while this tab is active
            </p>
          </div>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
          >
            <RefreshCw size={16} className={isFetching ? "motion-safe:animate-spin" : ""} />
            {isFetching ? "Checking…" : "Check now"}
          </button>
        </div>
        <Summary latest={latest} />
        <Services latest={latest} />
        <History checks={checks} />
      </main>
    </>
  )
}
