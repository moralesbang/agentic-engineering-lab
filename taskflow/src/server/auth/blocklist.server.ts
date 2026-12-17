import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex")
export function blocked({
  password,
  data = readFileSync(process.env.TASKFLOW_BLOCKLIST ?? "", "utf8"),
  checksum = process.env.TASKFLOW_BLOCKLIST_SHA256,
}: {
  password: string
  data?: string
  checksum?: string
}) {
  if (!data || digest(data) !== checksum || !data.endsWith("\n"))
    throw new Error("Blocklist unavailable")
  const entries = data.slice(0, -1).split("\n")
  if (entries.some((line) => !/^[a-f0-9]{64}$/.test(line)))
    throw new Error("Blocklist unavailable")
  return entries.includes(digest(password))
}
