import { createContext, useContext } from "react"
import type { ActiveSession } from "../../contracts/auth.contract"
export type Identity = Pick<ActiveSession, "userId" | "contextId">
export const IdentityContext = createContext<
  (Identity & { isCurrent: (id: string) => boolean }) | null
>(null)
export function useIdentity() {
  const identity = useContext(IdentityContext)
  if (!identity) throw new Error("Workspace not verified")
  return identity
}
