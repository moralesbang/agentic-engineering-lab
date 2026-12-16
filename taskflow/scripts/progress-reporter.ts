import type {
  Reporter as PlaywrightReporter,
  Suite,
  TestCase as BrowserTest,
} from "@playwright/test/reporter"
import type { Reporter as VitestReporter } from "vitest/reporters"
import type { TestCase, TestModule } from "vitest/node"

export default class ProgressReporter
  implements PlaywrightReporter, VitestReporter
{
  private total = 0
  private results = new Map<string, string>()

  private update({ id, state }: { id: string; state: string }) {
    this.results.set(id, state)
    this.report()
  }

  private report(done = false, error = false) {
    let passed = 0
    let failed = 0
    let skipped = 0
    for (const state of this.results.values()) {
      if (state === "passed") passed++
      if (state === "failed") failed++
      if (state === "skipped") skipped++
    }
    console.log(
      "TASKFLOW " +
        JSON.stringify({
          passed,
          failed,
          skipped,
          total: this.total,
          done,
          error,
        }),
    )
  }

  onTestCaseResult(test: TestCase) {
    this.update({ id: test.id, state: test.result().state })
  }

  onTestRunEnd(
    modules: readonly TestModule[],
    errors: readonly unknown[],
    reason: string,
  ) {
    for (const module of modules) {
      for (const test of module.children.allTests()) {
        this.total++
        this.results.set(test.id, test.result().state)
      }
    }
    this.report(
      true,
      errors.length > 0 ||
        reason === "interrupted" ||
        modules.some((m) => m.errors().length > 0),
    )
  }

  printsToStdio() {
    return true
  }

  onBegin(_config: unknown, suite: Suite) {
    this.total = suite.allTests().length
    this.report()
  }

  onTestEnd(test: BrowserTest) {
    const outcome = test.outcome()
    this.update({
      id: test.id,
      state:
        outcome === "unexpected"
          ? "failed"
          : outcome === "skipped"
            ? "skipped"
            : "passed",
    })
  }

  private hasErrors = false

  onError() {
    this.hasErrors = true
  }

  onEnd({ status }: { status: string }) {
    this.report(
      true,
      this.hasErrors || status === "interrupted" || status === "timedout",
    )
  }
}
