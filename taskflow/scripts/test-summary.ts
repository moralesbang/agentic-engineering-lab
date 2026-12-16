import { spawn } from "node:child_process"
import { createInterface } from "node:readline"

type Counts = { passed: number; failed: number; skipped: number }
const totals = { passed: 0, failed: 0, skipped: 0 }
const count = ({ passed, failed, skipped }: Counts) => passed + failed + skipped
const summary = ({ passed, failed, skipped }: Counts) =>
  `${passed} pasaron · ${failed} fallaron · ${skipped} omitidas`

let incomplete = false
for (const [name, script] of [
  ["Vitest", "test"],
  ["Playwright", "test:e2e"],
] as const) {
  console.log(`${name} · iniciando…`)
  const child = spawn(
    "bun",
    ["run", script, "--reporter=./scripts/progress-reporter.ts"],
    { stdio: ["ignore", "pipe", "ignore"] },
  )
  const exit = new Promise((resolve) => {
    child.on("close", resolve)
    child.on("error", () => resolve(null))
  })
  let result = {
    passed: 0,
    failed: 0,
    skipped: 0,
    total: 0,
    done: false,
    error: false,
  }
  for await (const line of createInterface({ input: child.stdout })) {
    if (!line.startsWith("TASKFLOW ")) continue
    result = JSON.parse(line.slice(9))
    const n = count(result)
    const progress = result.total ? `${n}/${result.total}` : String(n)
    const message = `${name} ${progress} · ${summary(result)}`
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K" + message)
    else if (result.done || (n && n % 20 === 0)) console.log(message)
  }
  const code = await exit
  if (process.stdout.isTTY) console.log()
  if (
    !result.done ||
    result.error ||
    !result.total ||
    count(result) !== result.total ||
    (code !== 0 && !result.failed)
  ) {
    incomplete = true
    console.error(
      `${name} · ejecución incompleta o con errores. Revisa con bun run ${script}`,
    )
  }
  totals.passed += result.passed
  totals.failed += result.failed
  totals.skipped += result.skipped
}
console.log(
  `Total${incomplete ? " parcial" : ""} ${count(totals)} · ${summary(totals)}`,
)
process.exitCode = incomplete || totals.failed ? 1 : 0
