import { useCallback, useEffect, useState } from "react"
export function useRetryAfter() {
  const [seconds, setSeconds] = useState(0)
  const [until, setUntil] = useState(0)
  const wait = useCallback((duration: number) => {
    setUntil(Date.now() + duration * 1000)
    setSeconds(duration)
  }, [])
  useEffect(() => {
    if (!until) return
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000))
      setSeconds(left)
      if (!left) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [until])
  return { seconds, wait }
}
