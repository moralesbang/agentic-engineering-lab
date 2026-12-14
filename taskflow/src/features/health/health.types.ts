export type Check = {
  state: "healthy" | "database" | "unreachable" | "invalid"
  time: number
  duration: number
}
