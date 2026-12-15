export const queryKeys = {
  projects: {
    list: () => ["projects"] as const,
  },
  issues: {
    list: ({ projectId }: { projectId: string }) =>
      ["issues", projectId] as const,
  },
  health: {
    history: () => ["health"] as const,
  },
}
