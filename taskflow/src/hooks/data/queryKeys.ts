export const queryKeys = {
  projects: {
    list: () => ["projects"] as const,
  },
  health: {
    history: () => ["health"] as const,
  },
}
