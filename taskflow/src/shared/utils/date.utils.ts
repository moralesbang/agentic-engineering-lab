export function formatTime(time: number) {
  return new Date(time).toLocaleTimeString()
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString()
}
