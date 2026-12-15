import { Link, useParams } from "@tanstack/react-router"
import { Header } from "../shared/components/Header"
import { Issues } from "../features/issues/components/Issues"

export function ProjectIssuesPage() {
  const { projectId } = useParams({ from: "/projects/$projectId/issues" })
  return (
    <>
      <Header>
        <Link
          data-testid="back-to-projects"
          to="/"
          className="text-indigo-700 hover:underline"
        >
          All projects
        </Link>
      </Header>
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-10">
        <h1 className="mb-6 text-3xl font-semibold">Project issues</h1>
        <Issues key={projectId} projectId={projectId} />
      </main>
    </>
  )
}
