import { useRetryAfter } from "./useRetryAfter"
import { useCallback, useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import type { SessionView } from "../../../contracts/auth.contract"
import { AccountError, accountRequest, inspectSession } from "../auth.api"
import { locked } from "../identity-lock.utils"

export function useWorkspaceSession() {
  const { seconds, wait } = useRetryAfter()
  const client = useQueryClient()
  const [view, setView] = useState<SessionView>()
  const [anonymousOwner, setAnonymousOwner] = useState<string>()
  const registrationComplete =
    view?.state === "registered" && view.userId === anonymousOwner
  const [failed, setFailed] = useState(false)
  const [masked, setMasked] = useState(true)
  const panel = useRef<HTMLFieldSetElement>(null)
  const blocked = useRef<AccountError | null>(null)
  const epoch = useRef(0)
  const current = useRef<string | undefined>(undefined)
  const timer = useRef<number | undefined>(undefined)
  const expire = useCallback(() => {
    epoch.current++
    clearTimeout(timer.current)
  }, [])
  const mask = useCallback(() => {
    epoch.current++
    clearTimeout(timer.current)
    if (panel.current) {
      panel.current.hidden = true
      panel.current.disabled = true
    }
    setMasked(true)
  }, [])
  const refresh = useCallback(
    async (explicit = false) => {
      const id = ++epoch.current
      const start = performance.now()
      try {
        const result = await locked({
          run: async () => {
            const existing = await inspectSession()
            if (existing.state === "signed_out" && blocked.current && !explicit)
              throw blocked.current
            if (
              existing.state !== "signed_out" ||
              (!explicit &&
                !["fresh", "anonymous_expired"].includes(existing.reason))
            )
              return existing
            const created = await accountRequest({
              action: "bootstrap",
              data: { explicit },
            }).catch((error) => {
              if (error instanceof AccountError && error.wait)
                blocked.current = error
              throw error
            })
            const verified = await inspectSession()
            if (
              verified.state === "signed_out" ||
              created.state === "signed_out" ||
              verified.contextId !== created.contextId
            )
              throw new Error("Cookies unavailable")
            return verified
          },
        })
        if (epoch.current !== id || document.hidden) return
        const remaining = 4500 - (performance.now() - start)
        if (remaining <= 0) throw new Error("Validation timed out")
        const generation =
          result.state === "signed_out" ? undefined : result.contextId
        if (current.current !== generation) {
          const filter = {
            predicate: (query: { queryKey: readonly unknown[] }) =>
              query.queryKey[0] !== "health",
          }
          void client.cancelQueries(filter)
          client.removeQueries(filter)
          client.getMutationCache().clear()
          current.current = generation
        }
        clearTimeout(timer.current)
        if (result.state !== "signed_out") {
          const ttl = Math.min(
            remaining,
            Date.parse(result.expiresAt) - Date.now(),
          )
          if (ttl <= 0) throw new Error("Session expired")
          timer.current = window.setTimeout(
            () => window.dispatchEvent(new Event("taskflow-invalid")),
            ttl,
          )
        }
        blocked.current = null
        // Only an in-place upgrade of the verified anonymous workspace is a link.
        setAnonymousOwner((previous) => {
          if (result.state === "anonymous") return result.userId
          if (result.state === "registered" && result.userId === previous)
            return previous
          return undefined
        })
        setView(result)
        setFailed(false)
        setMasked(false)
      } catch (error) {
        if (id !== epoch.current) return
        mask()
        void client.cancelQueries({
          predicate: (q) => q.queryKey[0] !== "health",
        })
        client.removeQueries({ predicate: (q) => q.queryKey[0] !== "health" })
        client.getMutationCache().clear()
        if (
          error instanceof AccountError &&
          error.detail.code === "rate_limited"
        ) {
          wait(Math.max(0, Math.ceil((error.retryAt - Date.now()) / 1000)))
          setView({ state: "signed_out", reason: "logout" })
        }
        setFailed(true)
      }
    },
    [client, mask, wait],
  )
  useEffect(() => {
    const invalidate = () => {
      mask()
      if (!document.hidden) void refresh()
    }
    const channel = new BroadcastChannel("taskflow-identity")
    channel.onmessage = invalidate
    const poll = window.setInterval(() => {
      if (!document.hidden && panel.current && !panel.current.disabled)
        void refresh()
    }, 2000)
    window.addEventListener("taskflow-invalid", invalidate)
    window.addEventListener("pagehide", mask)
    window.addEventListener("pageshow", invalidate)
    window.addEventListener("focus", invalidate)
    document.addEventListener("visibilitychange", invalidate)
    let disposed = false
    queueMicrotask(() => {
      if (!disposed) void refresh()
    })
    return () => {
      disposed = true
      expire()
      clearInterval(poll)
      channel.close()
      window.removeEventListener("taskflow-invalid", invalidate)
      window.removeEventListener("pagehide", mask)
      window.removeEventListener("pageshow", invalidate)
      window.removeEventListener("focus", invalidate)
      document.removeEventListener("visibilitychange", invalidate)
    }
  }, [refresh, mask, expire])
  const isCurrent = useCallback(
    (id: string) => current.current === id && !panel.current?.disabled,
    [],
  )
  return {
    registrationComplete,
    seconds,
    view,
    failed,
    refresh,
    mask,
    masked,
    panel,
    isCurrent,
  }
}
