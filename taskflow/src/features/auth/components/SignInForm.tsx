import { RetryNotice } from "./RetryNotice"
import type { SubmitEvent } from "react"
import type { SignInProps } from "./AccountControl.props"
import { useSignIn } from "../hooks/useSignIn"
export function SignInForm(props: SignInProps) {
  const { seconds, pending, error, submit } = useSignIn(props)
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || seconds) return
    const data = new FormData(event.currentTarget)
    void submit({
      email: data.get("email") as string,
      password: data.get("password") as string,
    })
  }
  return (
    <form className="account-form" onSubmit={handleSubmit}>
      <label htmlFor="login-email">Email</label>
      <input
        id="login-email"
        name="email"
        type="email"
        autoComplete="username"
        required
      />
      <label htmlFor="login-password">Password</label>
      <input
        id="login-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      {seconds ? (
        <RetryNotice seconds={seconds} />
      ) : (
        error && <p role="alert">{error.detail.error}</p>
      )}
      <button type="submit" disabled={pending || seconds > 0}>
        Sign in
      </button>
    </form>
  )
}
