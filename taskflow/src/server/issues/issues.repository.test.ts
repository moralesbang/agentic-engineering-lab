import { expect, test } from "vitest"
import {
  connection,
  seedAccount,
  withDatabase,
} from "../db/fixtures.test-utils"
import type { IssueStatus } from "../../contracts/issues.contract"
import {
  createIssue,
  listIssues,
  updateIssue,
} from "./issues.repository.server"
const projectId = "existing"

async function fixture(
  run: (input: {
    tx: ReturnType<typeof connection>
    userId: string
  }) => Promise<void>,
) {
  await withDatabase({
    afterMigration: ({ db, name }) => {
      if (name === "0002_project_creation")
        db.exec(
          "INSERT INTO Project(id,name) VALUES ('existing','Existing'),('other','Other')",
        )
    },
    run: async ({ path, db }) => {
      const userId = seedAccount({ db })
      const tx = connection({ path })
      try {
        await tx.projectMembership.createMany({
          data: [projectId, "other"].map((id) => ({
            projectId: id,
            userId,
            nameKey: id,
          })),
        })
        await run({ tx, userId })
      } finally {
        await tx.$disconnect()
      }
    },
  })
}

test("deny a foreign caller", async () =>
  fixture(async (scope) => {
    expect(
      await listIssues({ ...scope, userId: "foreign", projectId }),
    ).toBeNull()
  }))

test("upgrades populated projects and distinguishes missing projects", async () =>
  fixture(async (scope) => {
    for (const id of [projectId, "other"])
      expect(await listIssues({ ...scope, projectId: id })).toEqual([])
    expect(await listIssues({ ...scope, projectId: "missing" })).toBeNull()
    expect(
      await createIssue({
        ...scope,
        projectId: "missing",
        input: { title: "Missing" },
      }),
    ).toBeNull()
  }))

const statuses: IssueStatus[] = ["todo", "in_progress", "done"]
const allowed = [
  "todo/in_progress",
  "in_progress/done",
  "in_progress/todo",
  "done/in_progress",
]
test.each(statuses.flatMap((from) => statuses.map((to) => ({ from, to }))))(
  "validates $from → $to",
  async ({ from, to }) =>
    fixture(async (scope) => {
      const issue = await scope.tx.issue.create({
        data: { projectId, title: "Repeated title", status: from },
      })
      const saved = await updateIssue({
        ...scope,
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
        await scope.tx.issue.findUnique({ where: { id: issue.id } }),
      ).toMatchObject(expected)
    }),
)

test("scopes assignment and permits one writer per revision", async () =>
  fixture(async (scope) => {
    const issue = await createIssue({
      ...scope,
      projectId,
      input: { title: "Assignment", assignee: "Ada" },
    })
    expect(issue).toMatchObject({ revision: 0, status: "todo" })
    const issueId = issue!.id
    const change = {
      ...scope,
      projectId,
      issueId,
      input: { revision: 0, assignee: "Jo" },
    }
    expect(
      await updateIssue({ ...scope, ...change, projectId: "other" }),
    ).toBeNull()
    const outcomes = await Promise.all([
      updateIssue(change),
      updateIssue({
        ...scope,
        ...change,
        input: { revision: 0, assignee: "Lee" },
      }),
    ])
    expect(outcomes.filter((result) => result === "conflict")).toHaveLength(1)
    expect(outcomes.find((result) => result !== "conflict")).toMatchObject({
      revision: 1,
      status: "todo",
    })
    expect(
      await updateIssue({
        ...scope,
        projectId,
        issueId,
        input: { revision: 1, assignee: null },
      }),
    ).toMatchObject({ revision: 2, assignee: null })
    expect(await listIssues({ ...scope, projectId: "other" })).toEqual([])
  }))

test("orders tied creation times by descending ID within the project", async () =>
  fixture(async (scope) => {
    const createdAt = new Date(0)
    await scope.tx.issue.createMany({
      data: ["a", "b"].map((id) => ({
        projectId: "other",
        id,
        createdAt,
        title: "Repeated title",
      })),
    })
    expect(
      (await listIssues({ ...scope, projectId: "other" }))?.map(
        (issue) => issue.id,
      ),
    ).toEqual(["b", "a"])
  }))
