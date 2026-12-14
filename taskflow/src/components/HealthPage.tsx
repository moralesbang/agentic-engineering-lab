import { Link } from "@tanstack/react-router"
import { ArrowLeft, RefreshCw } from "lucide-react"
import { useHealth } from "../hooks/data/useHealth"
import { intervalSeconds } from "../hooks/data/health.constants"
import { Header } from "./Header"
import { Summary } from "./Summary"
import { Services } from "./Services"
import { History } from "./History"
import { Skeleton } from "./Skeleton"

export function HealthPage() {
  const { checks, latest, isFetching, refetch } = useHealth()
  return (
    <>
      <Header>
        <Link
          data-testid="back-to-projects"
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
            <RefreshCw size={16} />
            Check now
          </button>
        </div>
        {latest ? (
          <>
            <Summary latest={latest} />
            <Services latest={latest} />
            <History checks={checks} />
          </>
        ) : (
          <div aria-busy="true" className="space-y-5">
            <Skeleton className="h-28" />
            <Skeleton className="h-56" />
            <Skeleton className="h-40" />
          </div>
        )}
      </main>
    </>
  )
}
