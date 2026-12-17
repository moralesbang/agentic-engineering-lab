import { failure } from "./errors.server"
export function limited({ wait }: { wait: number }) {
  const response = failure("rate_limited")
  response.headers.set("Retry-After", String(wait))
  return response
}
