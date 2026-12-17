import type { SessionView } from "../../../contracts/auth.contract"
export type AccountProps = {
  view: SessionView
  refresh: (explicit?: boolean) => Promise<void>
  mask: () => void
}
export type SignInProps = AccountProps & {
  confirmLoss: boolean
  warn: () => void
}
export type SwitchProps = { onLink: () => void; onConfirm: () => void }
