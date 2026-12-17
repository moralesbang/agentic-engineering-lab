import type { Credentials, AuthError } from "../../contracts/auth.contract"
const address =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
export function validate({ email, password }: Credentials) {
  const fields: NonNullable<AuthError["fields"]> = {}
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !address.test(email.trim())
  )
    fields.email = "Enter one valid email address, up to 254 characters."
  if (
    typeof password !== "string" ||
    /[\uD800-\uDFFF]/u.test(password) ||
    Array.from(password).length < 15 ||
    Array.from(password).length > 128
  )
    fields.password = "Use 15 to 128 characters."
  return fields
}
export const emailKeyFor = ({ email }: { email: string }) =>
  email.trim().toLowerCase()
