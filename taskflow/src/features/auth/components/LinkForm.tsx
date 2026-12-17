import { RetryNotice } from "./RetryNotice"
import { useEffect, type SubmitEvent } from "react"
import type { AccountProps } from "./AccountControl.props"
import { useLink } from "../hooks/useLink"

export function LinkForm(props: AccountProps) {
  const { seconds, submit, pending, error } = useLink(props)
  useEffect(() => {
    const id = error?.fields?.email
      ? "link-email"
      : error?.fields?.password
        ? "link-password"
        : undefined
    if (id) document.getElementById(id)?.focus()
  }, [error])
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || seconds) return
    const form = event.currentTarget
    const data = new FormData(form)
    void submit({
      email: data.get("email") as string,
      password: data.get("password") as string,
    })
  }
  return (
    <form className="account-form" onSubmit={handleSubmit} noValidate>
      <p>
        Clearing browser data or 365 days of inactivity can permanently end
        access to your work. Link an account, then sign in to return.
      </p>
      <p>Use 15 to 128 characters. Forgotten passwords cannot be reset.</p>
      <label htmlFor="link-email">Email</label>
      <input
        id="link-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        aria-invalid={!!error?.fields?.email}
        aria-describedby="email-error"
      />
      <span id="email-error">{error?.fields?.email}</span>
      <label htmlFor="link-password">Password</label>
      <input
        id="link-password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        aria-invalid={!!error?.fields?.password}
        aria-describedby="password-error"
      />
      <span id="password-error">{error?.fields?.password}</span>
      {seconds ? (
        <RetryNotice seconds={seconds} />
      ) : (
        error && <p role="alert">{error.error}</p>
      )}
      <button type="submit" disabled={pending || seconds > 0}>
        Link account
      </button>
    </form>
  )
}
