import type { Identity } from "./shared/hooks/useIdentity"
export const queryKeys = {
  projects: {
    list: ({ userId, contextId }: Identity) =>
      ["projects", userId, contextId] as const,
  },
  issues: {
    list: ({
      userId,
      contextId,
      projectId,
    }: Identity & { projectId: string }) =>
      ["issues", userId, contextId, projectId] as const,
  },
  health: { history: () => ["health"] as const },
}
