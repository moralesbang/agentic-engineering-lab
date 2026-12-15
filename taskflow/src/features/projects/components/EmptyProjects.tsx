import { Check, ListChecks } from "lucide-react"

export function EmptyProjects() {
  return (
    <div
      data-testid="empty-projects"
      className="grid min-h-80 place-items-center rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center sm:min-h-96"
    >
      <div>
        <div
          aria-hidden="true"
          className="relative mx-auto mb-4 grid h-32 w-56 place-items-center"
        >
          <div className="grid-paper absolute inset-0" />
          <div className="absolute h-19 w-16 -translate-x-4 -rotate-12 rounded-xl border border-indigo-200 bg-indigo-100" />
          <div className="relative grid h-20 w-17 translate-x-2 rotate-8 place-items-center rounded-xl border border-slate-200 bg-white text-indigo-600 shadow-md shadow-indigo-100">
            <ListChecks size={36} strokeWidth={1.6} />
            <span className="absolute -right-2 -bottom-1 rounded-full bg-indigo-600 p-1 text-white ring-3 ring-white">
              <Check size={14} strokeWidth={3} />
            </span>
          </div>
        </div>
        <h2 className="text-lg font-semibold tracking-tight">
          No projects yet
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Your local projects will appear here.
        </p>
      </div>
    </div>
  )
}
