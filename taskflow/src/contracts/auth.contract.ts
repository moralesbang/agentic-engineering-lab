export type ActiveSession = {
  userId: string
  contextId: string
  hasSavedWork: boolean
  expiresAt: string
} & ({ state: "anonymous" } | { state: "registered"; email: string })
export type SignedOut = {
  state: "signed_out"
  reason:
    | "fresh"
    | "anonymous_expired"
    | "registered_expired"
    | "logout"
    | "invalid"
}
export type SessionView = ActiveSession | SignedOut
export type Credentials = { email: string; password: string }
export type SignIn = Credentials & { confirmLoss: boolean }
export type Bootstrap = { explicit: boolean }
export type AuthError = {
  code:
    | "session_required"
    | "forbidden"
    | "unsupported_media"
    | "invalid_fields"
    | "context_changed"
    | "unavailable"
    | "choice_required"
    | "already_linked"
    | "email_taken"
    | "loss_confirmation_required"
    | "invalid_credentials"
    | "rate_limited"
  error: string
  fields?: { email?: string; password?: string }
}
