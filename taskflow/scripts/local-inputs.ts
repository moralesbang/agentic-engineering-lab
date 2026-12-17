import { readFileSync, writeFileSync } from "node:fs"
import { createHash, randomBytes } from "node:crypto"
import { spawnSync } from "node:child_process"
import { databaseUrl } from "../src/server/db/database-url"

// Public data pins. See provisioning.md for the upstream notices and review.
const checksum =
  "6d645ad185cb3d51ae2811e393d31babf9268af5d24670c7ea06ad7ac8dbcdc1"
const archiveHash =
  "LPcIu73i+ZV2fYPRDAd/JfaBblFUMVXSjupxkr0NU04wViVkYuzZ6ncw6pDgUdm7MMM5llMMzkbzhKrwXgv1tg=="
const sha = (value: string) => createHash("sha256").update(value).digest("hex")
function buildIndex({ archive, output }: { archive: string; output: string }) {
  const input = readFileSync(archive)
  if (createHash("sha512").update(input).digest("base64") !== archiveHash)
    throw new Error()
  const extracted = spawnSync(
    "tar",
    ["-xzOf", "-", "package/src/passwords.json"],
    { input, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
  )
  if (extracted.status !== 0) throw new Error()
  const entries: string[] = JSON.parse(extracted.stdout)
  const digests = new Set(entries.map(sha))
  for (const pattern of [
    "0",
    "1",
    "a",
    "1234567890",
    "123456789",
    "password",
    "Password",
    "taskflow",
    "TaskFlow",
    " ",
  ]) {
    for (let n = 15; n <= 128; n++)
      digests.add(sha(pattern.repeat(n).slice(0, n)))
  }
  const data = Array.from(digests).sort().join("\n") + "\n"
  if (sha(data) !== checksum) throw new Error()
  writeFileSync(output, data, { mode: 0o600, flag: "wx" })
}

const [mode, archive, output] = process.argv.slice(2)
try {
  if (mode === "index" && archive && output) buildIndex({ archive, output })
  else if (mode === "init" || mode === "dev" || mode === "start") {
    const options = { service: "TaskFlow.Attempts", name: sha(databaseUrl()) }
    const key = await Bun.secrets.get(options)
    if (mode === "init") {
      if (key === null)
        await Bun.secrets.set({
          ...options,
          value: randomBytes(32).toString("base64"),
        })
    } else {
      if (
        !key ||
        sha(readFileSync(process.env.TASKFLOW_BLOCKLIST ?? "", "utf8")) !==
          checksum
      )
        throw new Error()
      const child = Bun.spawn(["bun", "run", mode], {
        env: {
          ...process.env,
          TASKFLOW_ATTEMPT_KEY: key,
          TASKFLOW_BLOCKLIST_SHA256: checksum,
        },
        stdin: "inherit",
        stdout: "inherit",
        stderr: "inherit",
      })
      process.exitCode = await child.exited
    }
  } else throw new Error()
} catch {
  console.error(
    mode === "index"
      ? "Unable to prepare offline index."
      : "Check the secret store, database selection and offline index.",
  )
  process.exitCode = 1
}
