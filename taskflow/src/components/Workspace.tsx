import { Link } from "@tanstack/react-router"
import { Check, ChevronRight, HardDrive, ListChecks, RefreshCw } from "lucide-react"
import { Header } from "./Header"
import { useHealth } from "./useHealth"

function DatabaseStatus() {
  const { latest, isFetching, refetch } = useHealth()
  const connected = latest?.state === "healthy"
  return (
    <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
      <Link
        to="/health"
        aria-label="Application health"
        className="flex items-center gap-1 rounded-md px-2 py-2 hover:bg-slate-100"
      >
        <span className="mr-1 hidden font-semibold sm:inline">Health</span>
        <output className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${connected ? "bg-emerald-500" : latest ? "bg-amber-500" : "bg-slate-300"}`}
          />
          {connected ? "Connected" : latest ? "Unavailable" : "Checking…"}
        </output>
        <ChevronRight size={14} />
      </Link>
      <button
        type="button"
        aria-label="Check database"
        title="Check database"
        disabled={isFetching}
        onClick={() => void refetch()}
        className="cursor-pointer rounded-md p-2 hover:bg-slate-100 disabled:cursor-wait"
      >
        <RefreshCw size={14} className={isFetching ? "motion-safe:animate-spin" : ""} />
      </button>
    </div>
  )
}

function EmptyProjects() {
  return (
    <div className="grid min-h-80 place-items-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center sm:min-h-96">
      <div>
        <div aria-hidden="true" className="relative mx-auto mb-4 grid h-32 w-56 place-items-center">
          <div className="grid-paper absolute inset-0" />
          <div className="absolute h-19 w-16 -translate-x-4 -rotate-12 rounded-xl border border-indigo-200 bg-indigo-100" />
          <div className="relative grid h-20 w-17 translate-x-2 rotate-8 place-items-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-md shadow-indigo-100">
            <ListChecks size={36} strokeWidth={1.6} />
            <span className="absolute -right-2 -bottom-1 rounded-full bg-indigo-600 p-1 text-white ring-3 ring-white">
              <Check size={14} strokeWidth={3} />
            </span>
          </div>
        </div>
        <h2 className="text-lg font-semibold tracking-tight">No projects yet</h2>
        <p className="mt-1 text-sm text-slate-500">Your local projects will appear here.</p>
      </div>
    </div>
  )
}

export function Workspace() {
  return (
    <>
      <Header>
        <DatabaseStatus />
      </Header>
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-10 sm:py-16">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <HardDrive size={16} /> Local workspace
        </p>
        <h1 className="mt-2 mb-6 text-3xl font-semibold tracking-tight">Projects</h1>
        <EmptyProjects />
      </main>
    </>
  )
}
