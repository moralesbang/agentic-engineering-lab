import { Plus } from "lucide-react"
import { useState, type SubmitEvent } from "react"
import { DuplicateNameError } from "../hooks/data/project.api"
import { useCreateProject } from "../hooks/data/useCreateProject"

export function ProjectForm() {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [invalid, setInvalid] = useState(false)
  const creation = useCreateProject({
    onCreate: () => {
      setName("")
      setDescription("")
    },
  })
  const duplicate = creation.error instanceof DuplicateNameError

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creation.isPending) return
    const trimmedName = name.trim()
    if (!trimmedName) {
      setInvalid(true)
      return
    }
    creation.mutate({ name: trimmedName, description })
  }

  return (
    <form
      className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5"
      data-testid="project-form"
      aria-busy={creation.isPending}
      onSubmit={handleSubmit}
    >
      <label htmlFor="project-name" className="text-sm font-medium">
        Project name
      </label>

      <input
        id="project-name"
        required
        value={name}
        disabled={creation.isPending}
        aria-invalid={invalid || duplicate}
        aria-describedby={invalid || duplicate ? "name-error" : undefined}
        onChange={(event) => {
          setName(event.target.value)
          setInvalid(false)
          creation.reset()
        }}
        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 outline-indigo-600"
      />
      {(invalid || duplicate) && (
        <p
          id="name-error"
          data-error={duplicate ? "duplicate" : "required"}
          role="alert"
          className="text-sm text-red-700"
        >
          {duplicate ? "A project with this name already exists." : "Enter a project name."}
        </p>
      )}
      <label htmlFor="project-description" className="text-sm font-medium">
        Description <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <textarea
        id="project-description"
        rows={2}
        value={description}
        disabled={creation.isPending}
        onChange={(event) => setDescription(event.target.value)}
        className="min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 outline-indigo-600"
      />
      <button
        type="submit"
        disabled={creation.isPending}
        className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:justify-self-end"
      >
        <Plus size={16} /> Create project
      </button>
      {creation.isError && !duplicate && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          Could not create project. Please try again.
        </p>
      )}
    </form>
  )
}
