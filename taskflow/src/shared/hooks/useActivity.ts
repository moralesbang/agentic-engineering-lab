import { useRef } from "react"

// Navigation and explicit retries count once. Automatic refetches stay passive.
export function useActivity() {
  const manual = useRef(true)
  return {
    consume: () => {
      const value = manual.current
      manual.current = false
      return value
    },
    mark: () => {
      manual.current = true
    },
  }
}
