import { useState } from "react"
import { locked } from "../identity-lock.utils"
import { accountRequest, inspectSession } from "../auth.api"
import type { AccountProps } from "../components/AccountControl.props"

export function useLogout({ view, refresh, mask }: AccountProps) {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const logout = async () => {
    if (pending || view.state !== "registered") return
    mask()
    setPending(true)
    let ended = false
    try {
      await locked({
        run: async () => {
          const current = await inspectSession()
          if (
            current.state !== "registered" ||
            current.contextId !== view.contextId
          )
            return
          await accountRequest({
            action: "logout",
            contextId: view.contextId,
            data: {},
          })
          ended = true
        },
      })
    } catch {
      setFailed(true)
    } finally {
      const channel = new BroadcastChannel("taskflow-identity")
      channel.postMessage("invalidate")
      await refresh(ended)
      channel.postMessage("invalidate")
      channel.close()
      setPending(false)
    }
  }
  return { logout, pending, failed }
}
