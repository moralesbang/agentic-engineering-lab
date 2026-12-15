import { Link } from "@tanstack/react-router"
import { ChevronRight, RefreshCw } from "lucide-react"
import { useHealth } from "../hooks/useHealth"
import { Skeleton } from "../../../shared/components/Skeleton"

export function DatabaseStatus() {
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
        <output
          aria-busy={!latest}
          data-state={latest?.state}
          className="flex items-center gap-2"
        >
          {latest ? (
            <>
              <span
                className={`size-2 rounded-full ${connected ? "bg-emerald-500" : "bg-amber-500"}`}
              />
              {connected ? "Connected" : "Unavailable"}
            </>
          ) : (
            <Skeleton className="h-4 w-20" />
          )}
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
        <RefreshCw size={14} />
      </button>
    </div>
  )
}
