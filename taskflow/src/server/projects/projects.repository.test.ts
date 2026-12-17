import { test, expect } from "vitest"
import {
  connection,
  seedAccount,
  withDatabase,
  rejectInsert,
} from "../db/fixtures.test-utils"
import { write } from "../db/transaction.server"
import { createProject } from "./projects.repository.server"
test("owner uniqueness and atomic rollback", async () => {
  await withDatabase({
    run: async ({ db, path }) => {
      const clients = [connection({ path }), connection({ path })]
      const userId = seedAccount({ db })
      const name = "Árbol" + "a".repeat(1500)
      const add = (index: number, value: string) =>
        write({
          client: clients[index]!,
          operation: (tx) =>
            createProject({ tx, userId, name: value, description: null }),
        })
      try {
        const outcomes = await Promise.all([
          add(0, name),
          add(1, " " + name.normalize("NFD").toUpperCase() + " "),
        ])
        expect(outcomes.filter(Boolean)).toHaveLength(1)
        const restore = rejectInsert({ db, table: "ProjectMembership" })
        await expect(add(0, "failure")).rejects.toThrow(/./)
        restore()
        expect(await clients[0]!.project.count()).toBe(1)
        expect(await clients[1]!.projectMembership.count()).toBe(1)
      } finally {
        await Promise.all(clients.map((c) => c.$disconnect()))
      }
    },
  })
})
