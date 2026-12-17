export async function privateRequest({
  url,
  contextId,
  activity = true,
  options,
}: {
  url: string
  contextId: string
  activity?: boolean
  options: RequestInit
}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...Object.fromEntries(new Headers(options.headers)),
      "X-TaskFlow-Request": "1",
      "X-TaskFlow-Context": contextId,
      ...(activity ? { "X-TaskFlow-Activity": "user" } : {}),
    },
  })
  if (
    response.status === 401 ||
    (response.status === 409 &&
      (
        await response
          .clone()
          .json()
          .catch(() => null)
      )?.code === "context_changed")
  ) {
    window.dispatchEvent(new Event("taskflow-invalid"))
    throw new Error("Workspace changed")
  }
  return response
}
