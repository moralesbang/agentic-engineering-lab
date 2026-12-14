import { range } from "../../../shared/utils/range.utils"
import { Skeleton } from "../../../shared/components/Skeleton"

export function ProjectsSkeleton() {
  return (
    <div
      aria-busy="true"
      data-testid="projects-skeleton"
      className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white"
    >
      {range(3).map((row) => (
        <div key={row} className="flex items-center gap-4 p-5">
          <Skeleton className="size-9" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}
