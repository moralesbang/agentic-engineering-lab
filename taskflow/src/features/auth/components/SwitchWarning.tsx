import type { SwitchProps } from "./AccountControl.props"
export function SwitchWarning({ onLink, onConfirm }: SwitchProps) {
  return (
    <div className="grid gap-3 text-sm">
      <p>
        Switching accounts permanently ends access to your anonymous work. Your
        projects stay separate. Link this workspace first to keep access.
      </p>
      <button className="account-action" onClick={onLink}>
        Link account
      </button>
      <button className="account-action text-red-800" onClick={onConfirm}>
        Switch and lose access
      </button>
    </div>
  )
}
