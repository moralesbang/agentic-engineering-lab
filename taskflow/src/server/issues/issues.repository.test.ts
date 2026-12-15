import { afterAll, beforeAll, expect, test, vi } from "vitest"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import type { IssueStatus } from "../../contracts/issues.contract"
import { database } from "../db/client.server"
import {
  createIssue,
  listIssues,
  updateIssue,
} from "./issues.repository.server"

const dir = mkdtempSync(join(tmpdir(), "taskflow-issues-"))
const projectId = "existing"
beforeAll(() => {
  const path = join(dir, "test.db")
  vi.stubEnv("TASKFLOW_DB", path)
  const db = new DatabaseSync(path)
  for (const migration of [
    "0001_init",
    "0002_project_creation",
    "0003_issues",
  ]) {
    db.exec(
      readFileSync(
        join("prisma/migrations", migration, "migration.sql"),
        "utf8",
      ),
    )
    if (migration === "0002_project_creation")
      db.exec(
        "INSERT INTO Project(id,name) VALUES ('existing','Existing'),('other','Other')",
      )
  }
  db.close()
})
afterAll(async () => {
  await database().$disconnect()
  vi.unstubAllEnvs()
  rmSync(dir, { recursive: true, force: true })
})

test("upgrades populated projects and distinguishes missing projects", async () => {
  for (const id of [projectId, "other"])
    expect(await listIssues({ projectId: id })).toEqual([])
  expect(await listIssues({ projectId: "missing" })).toBeNull()
  expect(
    await createIssue({ projectId: "missing", input: { title: "Missing" } }),
  ).toBeNull()
})

const statuses: IssueStatus[] = ["todo", "in_progress", "done"]
const allowed = [
  "todo/in_progress",
  "in_progress/done",
  "in_progress/todo",
  "done/in_progress",
]
test.each(statuses.flatMap((from) => statuses.map((to) => ({ from, to }))))(
  "validates $from → $to",
  async ({ from, to }) => {
    const issue = await database().issue.create({
      data: { projectId, title: "Repeated title", status: from },
    })
    const saved = await updateIssue({
      projectId,
      issueId: issue.id,
      input: { revision: 0, status: to },
    })
    const valid = allowed.includes(from + "/" + to)
    const expected = {
      status: valid ? to : from,
      revision: valid ? 1 : 0,
      assignee: null,
    }
    const updated = expect.objectContaining(expected)
    expect(saved).toEqual(valid ? updated : "conflict")
    expect(
      await database().issue.findUnique({ where: { id: issue.id } }),
    ).toMatchObject(expected)
  },
)

test("scopes assignment and permits one writer per revision", async () => {
  const issue = await createIssue({
    projectId,
    input: { title: "Assignment", assignee: "Ada" },
  })
  expect(issue).toMatchObject({ revision: 0, status: "todo" })
  const issueId = issue!.id
  const change = { projectId, issueId, input: { revision: 0, assignee: "Jo" } }
  expect(await updateIssue({ ...change, projectId: "other" })).toBeNull()
  const outcomes = await Promise.all([
    updateIssue(change),
    updateIssue({ ...change, input: { revision: 0, assignee: "Lee" } }),
  ])
  expect(outcomes.filter((result) => result === "conflict")).toHaveLength(1)
  expect(outcomes.find((result) => result !== "conflict")).toMatchObject({
    revision: 1,
    status: "todo",
  })
  expect(
    await updateIssue({
      projectId,
      issueId,
      input: { revision: 1, assignee: null },
    }),
  ).toMatchObject({ revision: 2, assignee: null })
  expect(await listIssues({ projectId: "other" })).toEqual([])
})

test("orders tied creation times by descending ID within the project", async () => {
  const createdAt = new Date(0)
  await database().issue.createMany({
    data: ["a", "b"].map((id) => ({
      projectId: "other",
      id,
      createdAt,
      title: "Repeated title",
    })),
  })
  expect(
    (await listIssues({ projectId: "other" }))?.map((issue) => issue.id),
  ).toEqual(["b", "a"])
})
