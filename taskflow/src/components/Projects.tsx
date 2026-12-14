import { ClientOnly } from "@tanstack/react-router"
import { useQuery } from "@tanstack/react-query"
import { Folder } from "lucide-react"
import { EmptyProjects } from "./EmptyProjects"
import { ProjectForm } from "./ProjectForm"
import { ProjectsSkeleton } from "./ProjectsSkeleton"
import { projectsKey } from "./project.constants"
import { loadProjects } from "./project.api"

export function Projects() {
  const { data, isError, refetch } = useQuery({
    queryKey: projectsKey,
    queryFn: ({ signal }) => loadProjects(signal),
    retry: false,
  })
  return (
    <>
      <ClientOnly>
        <ProjectForm />
      </ClientOnly>
      {isError && (
        <p data-testid="projects-load-error" role="alert" className="mb-4 text-sm text-red-700">
          Could not load projects.{" "}
          <button type="button" className="cursor-pointer underline" onClick={() => void refetch()}>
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
                <h2 className="font-semibold wrap-anywhere">{project.name}</h2>
                {project.description && (
                  <p className="my-1 text-sm wrap-anywhere whitespace-pre-wrap text-slate-600">
                    {project.description}
                  </p>
                )}
                <p className="text-xs text-slate-500">
                  Created{" "}
                  <time dateTime={project.createdAt}>
                    {new Date(project.createdAt).toLocaleDateString()}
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
