import { useState } from "react"
import { transitions } from "../../../contracts/issues.contract"
import { useSaveIssue } from "../hooks/useSaveIssue"
import type { IssueRowProps } from "./issues.props"
import { statusLabels, transitionLabels } from "./issues.labels"

export function IssueRow({ issue }: IssueRowProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = useSaveIssue({ projectId: issue.projectId })
  const value = draft ?? issue.assignee ?? ""
  const saveAssignee = (assignee: string | null) => {
    save.mutate(
      { issueId: issue.id, input: { assignee, revision: issue.revision } },
      { onSuccess: () => setDraft(null) },
    )
  }
  return (
    <li className="issue-panel" data-status={issue.status}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold wrap-anywhere">{issue.title}</h2>
        <span className="shrink-0 rounded bg-indigo-50 px-2 text-indigo-800">
          {statusLabels[issue.status]}
        </span>
      </div>
      {issue.description && (
        <p className="mt-2 wrap-anywhere whitespace-pre-wrap">
          {issue.description}
        </p>
      )}
      <p className="my-3 text-sm text-slate-600">
        Assigned to{" "}
        <strong data-testid="saved-assignee">
          {issue.assignee ?? "Nobody"}
        </strong>
      </p>
      <fieldset disabled={save.isPending} className="space-y-3">
        <label>
          Assignee
          <input value={value} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            data-testid="save-assignment"
            disabled={value.trim() === (issue.assignee ?? "")}
            onClick={() => saveAssignee(value)}
          >
            Save assignment
          </button>
          <button
            data-testid="clear-assignment"
            disabled={issue.assignee === null}
            onClick={() => saveAssignee(null)}
          >
            Clear assignment
          </button>
          {transitions[issue.status].map((status) => (
            <button
              key={status}
              data-target={status}
              onClick={() =>
                save.mutate({
                  issueId: issue.id,
                  input: { status, revision: issue.revision },
                })
              }
            >
              {issue.status === "done" ? "Reopen" : transitionLabels[status]}
            </button>
          ))}
        </div>
      </fieldset>
      {save.isError && (
        <p role="alert">
          {save.conflict
            ? "This issue changed. Review its current status and assignment before retrying."
            : "Could not save the change. Try again."}
        </p>
      )}
    </li>
  )
}
