import { HardDrive } from "lucide-react"
import { Header } from "./Header"
import { EmptyProjects } from "./EmptyProjects"
import { DatabaseStatus } from "./DatabaseStatus"

export function Workspace() {
  return (
    <>
      <Header>
        <DatabaseStatus />
      </Header>
      <main className="mx-auto max-w-5xl px-5 py-12 sm:px-10 sm:py-16">
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <HardDrive size={16} /> Local workspace
        </p>
        <h1 className="mt-2 mb-6 text-3xl font-semibold tracking-tight">Projects</h1>
        <EmptyProjects />
      </main>
    </>
  )
}
