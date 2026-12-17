import type { PropsWithChildren } from "react"
import { Link } from "@tanstack/react-router"
import { Layers } from "lucide-react"

export function Header({ children }: PropsWithChildren) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between px-5 sm:px-10">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight"
        >
          <span className="rounded-lg bg-indigo-600 p-1.5 text-white">
            <Layers size={20} />
          </span>
          TaskFlow
        </Link>
        {children}
      </div>
    </header>
  )
}
