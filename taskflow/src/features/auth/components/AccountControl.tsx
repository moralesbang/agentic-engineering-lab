import { useSwitchCheck } from "../hooks/useSignIn"
import { useLogout } from "../hooks/useLogout"
import { CircleUserRound } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"
import type { AccountProps } from "./AccountControl.props"
import { LinkForm } from "./LinkForm"
import { SignInForm } from "./SignInForm"
import { SwitchWarning } from "./SwitchWarning"
export function AccountControl(props: AccountProps) {
  const { logout, pending, failed } = useLogout(props)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState("")
  const anonymous = props.view.state === "anonymous"
  const registered = props.view.state === "registered"
  const label = anonymous ? "Link account" : registered ? "Account" : "Sign in"
  useLayoutEffect(() => {
    if (!mode) return
    if (!dialog.current?.open) dialog.current?.showModal()
    const target = mode === "Switch workspace" ? cancel : heading
    target.current?.focus()
  }, [mode])
  const check = useSwitchCheck(props)
  const startSignIn = async () => {
    const saved = await check()
    if (saved !== undefined) setMode(saved ? "Switch workspace" : "Sign in")
  }
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className="account-action"
        onClick={() => setMode(label)}
      >
        <CircleUserRound size={20} aria-hidden="true" />
        {label}
      </button>
      {anonymous && (
        <button
          type="button"
          className="account-action"
          onClick={() => void startSignIn()}
        >
          Sign in
        </button>
      )}
      {registered && (
        <button
          type="button"
          className="account-action"
          disabled={pending}
          onClick={() => void logout()}
        >
          Log out
        </button>
      )}
      {failed && <p role="alert">Logout could not be confirmed. Try again.</p>}
      <dialog
        ref={dialog}
        aria-labelledby="account-title"
        className="account-dialog"
        onClose={() => setMode("")}
      >
        <h2
          ref={heading}
          tabIndex={-1}
          id="account-title"
          className="mb-4 text-xl font-semibold"
        >
          {mode === "confirmed" ? "Sign in" : mode}
        </h2>
        {mode === "Link account" && (
          <>
            <LinkForm {...props} />
            <button
              type="button"
              className="account-action"
              onClick={() => void startSignIn()}
            >
              Sign in
            </button>
          </>
        )}
        {mode === "Switch workspace" && (
          <SwitchWarning
            onLink={() => setMode("Link account")}
            onConfirm={() => setMode("confirmed")}
          />
        )}
        {(mode === "Sign in" || mode === "confirmed") && (
          <SignInForm
            {...props}
            confirmLoss={mode === "confirmed"}
            warn={() => setMode("Switch workspace")}
          />
        )}
        {props.view.state === "registered" && (
          <p className="wrap-anywhere">{props.view.email}</p>
        )}
        <button
          type="button"
          className="account-action"
          ref={cancel}
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
      </dialog>
    </div>
  )
}
