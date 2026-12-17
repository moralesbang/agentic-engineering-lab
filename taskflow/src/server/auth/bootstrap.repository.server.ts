import { database } from "../db/client.server"
import { write } from "../db/transaction.server"
import { inspect, mint } from "./session.repository.server"
import { view } from "./session.handlers"
import { admit } from "./attempts.repository.server"
import { failure } from "./errors.server"
import { peerAddress } from "./request.server"

export async function bootstrap({
  request,
  peer,
  explicit,
}: {
  request: Request
  peer?: string
  explicit: boolean
}) {
  const tx = database()
  const current = await inspect({ request, tx })
  if (current.state === "active")
    return { body: await view({ tx, row: current.row }) }
  if (
    !explicit &&
    current.state !== "fresh" &&
    current.state !== "anonymous_expired"
  )
    throw failure("choice_required")
  const wait = await admit({
    action: "bootstrap",
    scope: "",
    peer: peerAddress({ request, peer }),
  })
  if (wait) return { wait }
  return write({
    operation: async (tx) => {
      const latest = await inspect({ request, tx })
      if (latest.state !== current.state) throw failure("context_changed")
      const user = await tx.user.create({ data: {} })
      const { cookie, row } = await mint({
        tx,
        userId: user.id,
        registered: false,
      })
      return {
        body: await view({ tx, row }),
        cookie,
        previous: current.row?.contextId,
        status: 201,
      }
    },
  })
}
