import { ClientOnly, Link } from "@tanstack/react-router"
import { Folder } from "lucide-react"
import { useProjects } from "../hooks/useProjects"
import { formatDate } from "../../../shared/utils/date.utils"
import { EmptyProjects } from "./EmptyProjects"
import { ProjectForm } from "./ProjectForm"
import { ProjectsSkeleton } from "./ProjectsSkeleton"

export function Projects() {
  const { data, isError, refetch } = useProjects()
  return (
    <>
      <ClientOnly>
        <ProjectForm />
      </ClientOnly>
      {isError && (
        <p
          data-testid="projects-load-error"
          role="alert"
          className="mb-4 text-sm text-red-700"
        >
          Could not load projects.{" "}
          <button
            type="button"
            className="cursor-pointer underline"
            onClick={() => void refetch()}
          >
            Try again
          </button>
        </p>
      )}
      {!data && !isError && <ProjectsSkeleton />}
      {data?.length === 0 && !isError && <EmptyProjects />}
      {data && data.length > 0 && (
        <ul
          aria-label="Projects"
          className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white"
        >
          {data.map((project) => (
            <li key={project.id} className="flex items-center gap-4 p-5">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <Folder size={20} />
              </span>
              <div>
                <h2 className="font-semibold wrap-anywhere">
                  <Link
                    className="text-indigo-700 hover:underline"
                    to="/projects/$projectId/issues"
                    params={{ projectId: project.id }}
                  >
                    {project.name}
                  </Link>
                </h2>
                {project.description && (
                  <p className="my-1 text-sm wrap-anywhere whitespace-pre-wrap text-slate-600">
                    {project.description}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Created{" "}
                  <time dateTime={project.createdAt}>
                    {formatDate(project.createdAt)}
                  </time>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
