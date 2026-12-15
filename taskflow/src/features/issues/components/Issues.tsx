import { range } from "../../../shared/utils/range.utils"
import { Skeleton } from "../../../shared/components/Skeleton"
import { useIssues } from "../hooks/useIssues"
import { IssueForm } from "./IssueForm"
import { IssueRow } from "./IssueRow"
import type { ProjectProps } from "./issues.props"

export function Issues({ projectId }: ProjectProps) {
  const { data, isFetching, isPending, isError, missing, refetch } = useIssues({
    projectId,
  })
  return (
    <>
      {isError && (
        <p role="alert" className="my-4 text-red-700">
          {missing ? "Project not found." : "Could not load issues."}{" "}
          <button className="underline" onClick={() => void refetch()}>
            Try again
          </button>
        </p>
      )}
      {data && !missing && <IssueForm projectId={projectId} />}
      <section aria-label="Issues" aria-busy={isFetching || isPending}>
        {isPending &&
          range(3).map((i) => (
            <div
              key={i}
              aria-hidden="true"
              className="my-4 space-y-3 rounded-xl border border-slate-200 p-5"
            >
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-64" />
            </div>
          ))}
        {data?.length === 0 && !isError && (
          <p data-testid="empty-issues" className="py-6 text-slate-500">
            No issues yet.
          </p>
        )}
        {data && data.length > 0 && !missing && (
          <ul className="space-y-4">
            {data.map((issue) => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
