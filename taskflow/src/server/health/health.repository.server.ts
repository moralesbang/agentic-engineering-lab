import { database } from "../db/client.server"

export async function checkDatabase() {
  // Reading the table also verifies that the initial migration ran.
  await database().project.findFirst({ select: { id: true } })
}
