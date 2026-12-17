import { WorkspaceGate } from "../features/auth/components/WorkspaceGate"
import { ProjectsSkeleton } from "../features/projects/components/ProjectsSkeleton"
import { HardDrive } from "lucide-react"
import { Projects } from "../features/projects/components/Projects"
import { DatabaseStatus } from "../features/health/components/DatabaseStatus"

export function WorkspacePage() {
  return (
    <WorkspaceGate
      navigation={<DatabaseStatus />}
      heading={
        <>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <HardDrive size={16} /> Local workspace
          </p>
          <h1 className="mt-2 mb-6 text-3xl font-semibold tracking-tight">
            Projects
          </h1>
        </>
      }
      pending={<ProjectsSkeleton />}
    >
      <Projects />
    </WorkspaceGate>
  )
}
