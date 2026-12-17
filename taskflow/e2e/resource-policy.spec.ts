import { expect } from "@playwright/test"
import {
  test,
  seeded,
  projects,
  issues,
  legacy,
  send,
  records,
} from "./auth.fixture"

for (const registered of [false, true]) {
  test(
    "seeded resource policy " + (registered ? "registered" : "anonymous"),
    async ({ request, db }) => {
      const a = await seeded({ api: request, db, registered })
      const b = await seeded({ api: request, db, registered })
      const owned = legacy(db),
        foreign = legacy(db),
        unassigned = legacy(db)
      const own = db.prepare(
        "INSERT INTO ProjectMembership(projectId,userId,nameKey) VALUES (?,?,?)",
      )
      own.run(owned.id, a.userId, owned.id)
      own.run(foreign.id, b.userId, foreign.id)
      const before = records(db)
      const activity = () =>
        db.prepare("SELECT lastActivityAt FROM Session ORDER BY id").all()
      const previous = activity()
      const targets = [
        owned,
        foreign,
        unassigned,
        { id: "missing", child: "missing" },
        { id: owned.id, child: foreign.child },
      ]
      const methods = [
        { path: projects },
        { path: projects, data: { name: "blocked" } },
        ...targets.flatMap(({ id, child }) => [
          { path: issues(id) },
          { path: issues(id), data: { title: "blocked" } },
          {
            path: issues(id) + "/" + child,
            method: "PATCH",
            data: { revision: 7, status: "done" },
          },
        ]),
      ]
      for (const options of methods) {
        const invoke = (headers: Record<string, string>) =>
          send({
            ...a,
            ...options,
            headers: {
              ...a.headers,
              "X-TaskFlow-Activity": "user",
              ...headers,
            },
          })
        expect((await invoke({ Cookie: "", Origin: "null" })).status()).toBe(
          401,
        )
        expect((await invoke({ Origin: "null" })).status()).toBe(403)
        if ("data" in options && options.data) {
          expect(
            (await invoke({ "Content-Type": "text/plain" })).status(),
          ).toBe(415)
          expect(
            (
              await send({ ...a, ...options, data: { ownerId: "other" } })
            ).status(),
          ).toBe(400)
          expect(
            (await send({ ...a, ...options, contextId: undefined })).status(),
          ).toBe(409)
        }
        const stale = await invoke({ "X-TaskFlow-Context": "old" })
        expect(stale.status()).toBe(409)
        expect(await stale.json()).toEqual({
          error: "Workspace changed.",
          code: "context_changed",
        })
      }
      expect(records(db)).toEqual(before)
      expect(activity()).toEqual(previous)
      db.exec("ALTER TABLE Session RENAME TO UnavailableSession")
      try {
        for (const options of methods) {
          const failed = await send({ ...a, ...options })
          expect(failed.status()).toBe(503)
          expect((await failed.json()).code).toBe("unavailable")
        }
      } finally {
        db.exec("ALTER TABLE UnavailableSession RENAME TO Session")
      }
    },
  )
}
