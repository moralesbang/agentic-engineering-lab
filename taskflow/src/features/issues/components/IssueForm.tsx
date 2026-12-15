import { useForm } from "@tanstack/react-form"
import type { SubmitEvent } from "react"
import { useSaveIssue } from "../hooks/useSaveIssue"
import type { ProjectProps } from "./issues.props"

export function IssueForm({ projectId }: ProjectProps) {
  const save = useSaveIssue({ projectId })
  const form = useForm({
    defaultValues: { title: "", description: "", assignee: "" },
    onSubmit: ({ value }) => {
      if (save.isPending || !value.title.trim()) return
      save.mutate({ input: value }, { onSuccess: () => form.reset() })
    },
  })

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (save.isPending) return
    void form.handleSubmit()
  }

  return (
    <form
      aria-label="Create issue"
      aria-busy={save.isPending}
      onSubmit={handleSubmit}
      className="issue-panel mb-6"
    >
      <fieldset disabled={save.isPending} className="grid gap-4">
        <form.Field name="title">
          {(field) => (
            <label>
              Title
              <input
                id="issue-title"
                required
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </label>
          )}
        </form.Field>
        <form.Field name="description">
          {(field) => (
            <label>
              Description (optional)
              <textarea
                id="issue-description"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </label>
          )}
        </form.Field>
        <form.Field name="assignee">
          {(field) => (
            <label>
              Assignee (optional)
              <input
                id="issue-assignee"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </label>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.title}>
          {(title) => (
            <button
              type="submit"
              className="justify-self-start bg-indigo-600 text-white"
              disabled={!title.trim()}
            >
              Create issue
            </button>
          )}
        </form.Subscribe>
      </fieldset>
      {save.isError && <p role="alert">Could not create issue. Try again.</p>}
    </form>
  )
}
