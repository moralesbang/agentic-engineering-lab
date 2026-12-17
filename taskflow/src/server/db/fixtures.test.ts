import { existsSync } from "node:fs"
import { expect, test } from "vitest"
import {
  barrier,
  rejectInsert,
  seedAccount,
  snapshot,
  withDatabase,
} from "./fixtures.test-utils"

test("a second connection sees committed data and failures clean up both handles", async () => {
  let file = ""
  await expect(
    withDatabase({
      through: "0003_issues",
      run: async ({ db, peer, path, clock }) => {
        file = path
        expect(existsSync(path)).toBe(true)
        const gate = barrier()
        const before = clock.now()
        const insert = async () => {
          await gate.pause()
          db.exec("INSERT INTO Project(id,name) VALUES ('b','B'),('a','A')")
        }
        const pending = insert()
        await gate.reached
        expect(snapshot({ db: peer, tables: ["Project"] }).Project).toEqual([])
        clock.advance({ ms: 1 })
        gate.release()
        await pending
        expect(clock.now().getTime()).toBe(before.getTime() + 1)
        expect(
          snapshot({ db: peer, tables: ["Project"] }).Project?.map(
            (row) => row.id,
          ),
        ).toEqual(["a", "b"])
        throw new Error("fixture failure")
      },
    }),
  ).rejects.toThrow("fixture failure")
  expect(existsSync(file)).toBe(false)
})

test("seed both account shapes without storing a password", async () => {
  await withDatabase({
    through: "0003_issues",
    run: ({ db }) => {
      db.exec(
        "CREATE TABLE User(id TEXT PRIMARY KEY, createdAt TEXT, emailKey TEXT, passwordHash TEXT, registeredAt TEXT)",
      )
      const anonymous = seedAccount({ db })
      const registered = seedAccount({
        db,
        registration: {
          emailKey: "test@example.test",
          passwordHash: "unusable",
        },
      })
      expect(
        db.prepare("SELECT id FROM User WHERE registeredAt IS NULL").get()?.id,
      ).toBe(anonymous)
      expect(
        db.prepare("SELECT id FROM User WHERE registeredAt IS NOT NULL").get()
          ?.id,
      ).toBe(registered)
    },
  })
})

test("insert fault affects both connections until removed", async () => {
  await withDatabase({
    through: "0003_issues",
    run: ({ db, peer }) => {
      const restore = rejectInsert({ db, table: "Project" })
      const insert = () =>
        peer.exec("INSERT INTO Project(id,name) VALUES ('fault','test')")
      expect(insert).toThrow("injected failure")
      restore()
      expect(insert).not.toThrow()
    },
  })
})
