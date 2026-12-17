import { useRetryAfter } from "./useRetryAfter"
import { useState } from "react"
import { locked } from "../identity-lock.utils"
import { inspectSession, accountRequest, AccountError } from "../auth.api"
import { validate } from "../../../shared/utils/credentials.utils"
import type { Credentials, AuthError } from "../../../contracts/auth.contract"
import type { AccountProps } from "../components/AccountControl.props"

export function useLink({ view, refresh }: AccountProps) {
  const { seconds, wait } = useRetryAfter()
  const [error, setError] = useState<AuthError>()
  const [pending, setPending] = useState(false)
  const submit = async (data: Credentials) => {
    const fields = validate(data)
    if (Object.keys(fields).length) {
      setError({
        code: "invalid_fields",
        error: "Check the highlighted fields.",
        fields,
      })
      return
    }
    setPending(true)
    setError(undefined)
    try {
      await locked({
        run: async () => {
          const current = await inspectSession()
          if (
            view.state !== "anonymous" ||
            current.state !== "anonymous" ||
            view.contextId !== current.contextId
          )
            return
          await accountRequest({
            action: "link",
            data,
            contextId: view.contextId,
          })
        },
      })
    } catch (reason) {
      if (reason instanceof AccountError && reason.wait) wait(reason.wait)
      if (
        reason instanceof AccountError &&
        ["invalid_fields", "email_taken", "rate_limited"].includes(
          reason.detail.code,
        )
      ) {
        setError(reason.detail)
        return
      }
      setError({
        code: "unavailable",
        error:
          "Could not confirm registration. Check your account before trying again.",
      })
    } finally {
      setPending(false)
    }
    await refresh()
    const channel = new BroadcastChannel("taskflow-identity")
    channel.postMessage("invalidate")
    channel.close()
  }
  return { seconds, submit, error, pending }
}
