import { test, expect } from "@playwright/test"
import { spawn, spawnSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { createHash, randomBytes } from "node:crypto"
import { withDatabase } from "../src/server/db/fixtures.test-utils"
import { credentials } from "./auth.fixture"

for (const upgrade of [true, false])
  test(
    "AC-33 offline assignment and protected restart " + upgrade,
    async ({ playwright }) => {
      await withDatabase({
        afterMigration: ({ db, name }) => {
          if (name === "0003_issues" && upgrade)
            db.exec(
              "INSERT INTO Project(id,name) VALUES ('old','Original');INSERT INTO Issue(id,title,projectId) VALUES ('old-issue','Initial','old')",
            )
        },
        run: async ({ path, db }) => {
          const port = "4198",
            baseURL = "http://127.0.0.1:" + port
          const env = {
            ...process.env,
            TASKFLOW_DB: path,
            TASKFLOW_ATTEMPT_KEY: randomBytes(32).toString("base64"),
            TASKFLOW_ORIGIN: baseURL,
            NITRO_PORT: port,
            NITRO_HOST: "127.0.0.1",
          }
          const run = async (action: () => Promise<void>) => {
            const server = spawn("bun", [".output/server/index.mjs"], {
              env,
              stdio: ["ignore", "pipe", "ignore"],
            })
            const closed = new Promise((resolve) =>
              server.once("exit", resolve),
            )
            try {
              await new Promise<void>((resolve, reject) => {
                server.stdout.once("data", () => resolve())
                server.once("exit", () =>
                  reject(new Error("Protected server did not start")),
                )
              })
              await action()
            } finally {
              server.kill()
              await closed
            }
          }
          const profile = () =>
            playwright.request.newContext({
              baseURL,
              extraHTTPHeaders: { Origin: baseURL, "X-TaskFlow-Request": "1" },
            })
          const api = await profile(),
            other = await profile()
          const account = credentials()
          let userId = "",
            contextId = ""
          try {
            await run(async () => {
              const start = await api.post("/api/auth/bootstrap", {
                data: { explicit: false },
              })
              expect(start.status()).toBe(201)
              expect(start.headers()["cache-control"]).toContain("no-store")
              const jar = await api.storageState()
              expect(jar.cookies.length).toBe(1)
              expect(jar.cookies[0]?.httpOnly).toBe(true)
              expect(
                (
                  await api.post("/api/auth/bootstrap", {
                    headers: { Origin: "http://127.0.0.1:4199" },
                    data: { explicit: false },
                  })
                ).status(),
              ).toBe(403)

              const link = await api.post("/api/auth/link", {
                data: account,
                headers: {
                  "X-TaskFlow-Context": (await start.json()).contextId,
                },
              })
              expect(link.status()).toBe(200)
              ;({ userId, contextId } = await link.json())
              expect(
                (
                  await other.post("/api/auth/bootstrap", {
                    data: { explicit: false },
                  })
                ).status(),
              ).toBe(201)
              expect(await (await api.get("/api/projects")).json()).toEqual([])
              expect(
                (await api.post("/api/assign-legacy", { data: {} })).status(),
              ).toBe(404)
            })
            const result = spawnSync(
              "bun",
              ["run", "assign:legacy", "--", "--user-id", userId, "--apply"],
              { env, stdio: "ignore" },
            )
            expect(result.status).toBe(0)
            // The next release blocks the existing password for new registrations.
            const sha = (value: string) =>
              createHash("sha256").update(value).digest("hex")
            const updated = sha(account.password) + "\n"
            const index = path + ".sha256"
            writeFileSync(index, updated)
            Object.assign(env, {
              TASKFLOW_BLOCKLIST: index,
              TASKFLOW_BLOCKLIST_SHA256: sha(updated),
            })
            await run(async () => {
              expect(await (await other.get("/api/projects")).json()).toEqual(
                [],
              )
              expect(
                (await other.get("/api/projects/old/issues")).status(),
              ).toBe(404)
              expect(
                await (await api.get("/api/projects")).json(),
              ).toHaveLength(upgrade ? 1 : 0)
              const write = await api.post("/api/projects/old/issues", {
                data: { title: "New" },
                headers: { "X-TaskFlow-Context": contextId },
              })
              expect(write.status()).toBe(upgrade ? 201 : 404)
              const headers = { "X-TaskFlow-Context": contextId }
              const create = () =>
                api.post("/api/projects", { headers, data: { name: "Trial" } })
              const saved = await create()
              expect(saved.status()).toBe(201)
              expect((await create()).status()).toBe(409)
              const path =
                "/api/projects/" + (await saved.json()).id + "/issues"
              const issue = await api.post(path, {
                headers,
                data: { title: "Issue" },
              })
              const target = path + "/" + (await issue.json()).id
              let revision = 0
              for (const change of [
                { assignee: "Sam" },
                { assignee: null },
                { status: "in_progress" },
                { status: "done" },
                { status: "in_progress" },
              ]) {
                const response = await api.patch(target, {
                  headers,
                  data: { revision, ...change },
                })
                expect(response.status()).toBe(200)
                expect((await response.json()).revision).toBe(++revision)
              }
              expect(await (await api.get(path)).json()).toHaveLength(1)
              db.exec("BEGIN IMMEDIATE")
              try {
                const conflict = await api.post("/api/projects", {
                  headers,
                  data: { name: "Denied" },
                })
                expect(conflict.status()).toBe(503)
                expect((await conflict.json()).code).toBe("unavailable")
              } finally {
                db.exec("ROLLBACK")
              }
              expect(
                await (await api.get("/api/projects")).json(),
              ).toHaveLength(upgrade ? 2 : 1)
              const session = await (
                await other.get("/api/auth/session")
              ).json()
              const otherHeaders = { "X-TaskFlow-Context": session.contextId }
              const blocked = await other.post("/api/auth/link", {
                headers: otherHeaders,
                data: { ...account, email: credentials().email },
              })
              expect(blocked.status()).toBe(400)
              expect((await blocked.json()).fields.password).toBeTruthy()
              const login = await other.post("/api/auth/sign-in", {
                headers: otherHeaders,
                data: { ...account, confirmLoss: false },
              })
              expect(login.status()).toBe(200)
              expect((await login.json()).userId).toBe(userId)
            })
          } finally {
            await api.dispose()
            await other.dispose()
          }
        },
      })
    },
  )
