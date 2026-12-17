import { WorkspaceGate } from "../features/auth/components/WorkspaceGate"
import { Skeleton } from "../shared/components/Skeleton"
import { Link, useParams } from "@tanstack/react-router"
import { Issues } from "../features/issues/components/Issues"

export function ProjectIssuesPage() {
  const { projectId } = useParams({ from: "/projects/$projectId/issues" })
  return (
    <WorkspaceGate
      navigation={
        <Link
          data-testid="back-to-projects"
          to="/"
          className="text-indigo-700 hover:underline"
        >
          All projects
        </Link>
      }
      heading={
        <>
          <h1 className="mb-6 text-3xl font-semibold">Project issues</h1>
        </>
      }
      pending={
        <div aria-busy="true">
          <Skeleton className="h-48 w-full" />
        </div>
      }
    >
      <Issues key={projectId} projectId={projectId} />
    </WorkspaceGate>
  )
}
