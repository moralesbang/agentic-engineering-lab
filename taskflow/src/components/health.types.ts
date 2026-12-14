export type Check = {
  state: "healthy" | "database" | "unreachable" | "invalid"
  time: number
  duration: number
}

export type LatestCheckProps = { latest: Check }
export type HistoryProps = { checks: Check[] }
