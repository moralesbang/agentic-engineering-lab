import { useRetryAfter } from "./useRetryAfter"
import { useState } from "react"
import { locked } from "../identity-lock.utils"
import { inspectSession, accountRequest, AccountError } from "../auth.api"
import type { Credentials } from "../../../contracts/auth.contract"
import type {
  SignInProps,
  AccountProps,
} from "../components/AccountControl.props"

export function useSignIn({
  view,
  refresh,
  mask,
  confirmLoss,
  warn,
}: SignInProps) {
  const { seconds, wait } = useRetryAfter()
  const [error, setError] = useState<AccountError>()
  const [pending, setPending] = useState(false)
  const submit = async (data: Credentials) => {
    setPending(true)
    mask()
    try {
      await locked({
        run: async () => {
          const current = await inspectSession()
          const contextId =
            view.state === "signed_out" ? "signed-out" : view.contextId
          if (
            (current.state === "signed_out"
              ? "signed-out"
              : current.contextId) !== contextId
          )
            return
          await accountRequest({
            action: "sign-in",
            data: { ...data, confirmLoss },
            contextId,
          })
        },
      })
    } catch (reason) {
      if (reason instanceof AccountError && reason.wait) wait(reason.wait)
      if (
        reason instanceof AccountError &&
        reason.detail.code === "loss_confirmation_required"
      )
        warn()
      else
        setError(
          reason instanceof AccountError
            ? reason
            : new AccountError(
                {
                  code: "unavailable",
                  error: "Check your connection and try again.",
                },
                0,
              ),
        )
    } finally {
      await refresh()
      setPending(false)
      const channel = new BroadcastChannel("taskflow-identity")
      channel.postMessage("invalidate")
      channel.close()
    }
  }
  return { seconds, pending, error, submit }
}

export function useSwitchCheck({ view, refresh }: AccountProps) {
  return async () => {
    try {
      const current = await locked({ run: inspectSession })
      if (
        current.state === "anonymous" &&
        view.state === "anonymous" &&
        view.contextId === current.contextId
      )
        return current.hasSavedWork
    } catch {
      // Refresh enters the unavailable state if the session still cannot be checked.
    }
    await refresh()
    return undefined
  }
}
