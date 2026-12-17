export async function locked<T>({ run }: { run: () => Promise<T> }) {
  if (!navigator.locks) throw new Error("Coordination unavailable")
  return navigator.locks.request("taskflow-identity", run)
}
