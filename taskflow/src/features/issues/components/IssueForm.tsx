import { useState, type SubmitEvent } from "react"
import { useSaveIssue } from "../hooks/useSaveIssue"
import type { ProjectProps } from "./issues.props"

export function IssueForm({ projectId }: ProjectProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [assignee, setAssignee] = useState("")
  const save = useSaveIssue({ projectId })
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    save.mutate(
      { input: { title, description, assignee } },
      {
        onSuccess: () => {
          setTitle("")
          setDescription("")
          setAssignee("")
        },
      },
    )
  }
  return (
    <form
      aria-label="Create issue"
      onSubmit={handleSubmit}
      className="issue-panel mb-6"
    >
      <fieldset disabled={save.isPending} className="grid gap-4">
        <label>
          Title
          <input
            id="issue-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Description (optional)
          <textarea
            id="issue-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label>
          Assignee (optional)
          <input
            id="issue-assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
        </label>
        <button
          className="justify-self-start bg-indigo-600 text-white"
          disabled={!title.trim()}
        >
          Create issue
        </button>
      </fieldset>
      {save.isError && <p role="alert">Could not create issue. Try again.</p>}
    </form>
  )
}
