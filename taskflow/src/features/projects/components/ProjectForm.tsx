import { useForm } from "@tanstack/react-form"
import { Plus } from "lucide-react"
import type { SubmitEvent } from "react"
import { useCreateProject } from "../hooks/useCreateProject"

export function ProjectForm() {
  const creation = useCreateProject({
    onCreate: () => {
      form.reset()
    },
  })
  const form = useForm({
    defaultValues: { name: "", description: "" },
    onSubmit: ({ value }) => {
      if (creation.isPending) return
      creation.mutate({
        name: value.name.trim(),
        description: value.description,
      })
    },
  })
  const duplicate = creation.isDuplicateName

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (creation.isPending) return
    void form.handleSubmit()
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

      <form.Field
        name="name"
        validators={{
          onSubmit: ({ value }) =>
            value.trim() ? undefined : "Enter a project name.",
        }}
      >
        {(field) => {
          const error = duplicate
            ? "A project with this name already exists."
            : field.state.meta.errorMap.onSubmit
          return (
            <>
              <input
                id="project-name"
                required
                value={field.state.value}
                disabled={creation.isPending}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "name-error" : undefined}
                onChange={(event) => {
                  field.handleChange(event.target.value)
                  creation.reset()
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 outline-indigo-600"
              />
              {error && (
                <p
                  id="name-error"
                  data-error={duplicate ? "duplicate" : "required"}
                  role="alert"
                  className="text-sm text-red-700"
                >
                  {error}
                </p>
              )}
            </>
          )
        }}
      </form.Field>
      <label htmlFor="project-description" className="text-sm font-medium">
        Description{" "}
        <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <form.Field name="description">
        {(field) => (
          <textarea
            id="project-description"
            rows={2}
            value={field.state.value}
            disabled={creation.isPending}
            onChange={(event) => field.handleChange(event.target.value)}
            className="min-w-0 resize-y rounded-lg border border-slate-300 px-3 py-2 outline-indigo-600"
          />
        )}
      </form.Field>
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
