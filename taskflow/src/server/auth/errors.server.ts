import type { AuthError } from "../../contracts/auth.contract"

const failures = {
  session_required: [401, "Session required."],
  forbidden: [403, "Request forbidden."],
  unsupported_media: [415, "Expected application/json."],
  invalid_fields: [400, "Invalid fields."],
  context_changed: [409, "Workspace changed."],
  unavailable: [503, "Service unavailable."],
  choice_required: [409, "Choose how to continue."],
  already_linked: [409, "Account already linked."],
  email_taken: [409, "Email already registered."],
  loss_confirmation_required: [409, "Confirm loss of access."],
  invalid_credentials: [401, "Incorrect email or password."],
  rate_limited: [429, "Please wait before retrying."],
} as const
export function failure(code: AuthError["code"], fields?: AuthError["fields"]) {
  const [status, error] = failures[code]
  return Response.json(
    { error, code, fields },
    { status, headers: { "Cache-Control": "no-store" } },
  )
}
