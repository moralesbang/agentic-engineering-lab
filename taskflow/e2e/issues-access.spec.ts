import { expect } from "@playwright/test"
import { test, seeded, issues, legacy, check, records } from "./auth.fixture"
for (const registered of [false, true])
  test("issue ownership " + String(registered), async ({ db, request }) => {
    const a = await seeded({ api: request, db, registered }),
      b = await seeded({ api: request, db, registered })
    const owned = legacy(db),
      foreign = legacy(db),
      unassigned = legacy(db),
      other = legacy(db)
    const own = db.prepare(
      "INSERT INTO ProjectMembership(projectId,userId,nameKey) VALUES (?,?,?)",
    )
    for (const p of [owned, other]) own.run(p.id, a.userId, p.id)
    own.run(foreign.id, b.userId, foreign.id)
    const before = records(db)
    const hidden = { error: "Project or issue not found." }
    for (const { id, child } of [
      foreign,
      unassigned,
      { id: "missing", child: "missing" },
    ]) {
      const path = issues(id)
      for (const options of [{ path }, { path, data: { title: "denied" } }])
        expect(await check({ ...a, ...options, status: 404 })).toEqual(hidden)
      for (const parent of [id, owned.id])
        expect(
          await check({
            ...a,
            path: issues(parent) + "/" + child,
            method: "PATCH",
            data: { revision: 99, status: "done" },
            status: 404,
          }),
        ).toEqual(hidden)
    }
    expect(
      await check({
        ...a,
        path: issues(other.id) + "/" + owned.child,
        method: "PATCH",
        data: { revision: 0, status: "done" },
        status: 404,
      }),
    ).toEqual(hidden)
    expect(records(db)).toEqual(before)
    const path = issues(owned.id)
    await check({
      ...a,
      path,
      data: { title: "x", userId: b.userId },
      status: 400,
    })
    const item = await check<{ id: string }>({
      ...a,
      path,
      data: { title: "x", assignee: "other@example.test" },
      status: 201,
    })
    expect(await check({ ...a, path })).toContainEqual(item)
    await check({
      ...a,
      path: path + "/" + item.id,
      method: "PATCH",
      data: { revision: 0, status: "in_progress" },
    })
  })
