import { argon2id, hash } from "argon2"
let running = 0
export async function bounded<T>({
  operation,
}: {
  operation: () => Promise<T>
}) {
  if (running >= 2) throw new Error("Password service busy")
  running++
  try {
    return await operation()
  } finally {
    running--
  }
}
export const encode = ({ password }: { password: string }) =>
  bounded({
    operation: () =>
      hash(password, {
        type: argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      }),
  })

import { verify } from "argon2"
import { randomBytes } from "node:crypto"
let dummy: Promise<string> | undefined
export async function matches({
  password,
  passwordHash,
}: {
  password: string
  passwordHash?: string | null
}) {
  dummy ??= encode({ password: randomBytes(32).toString("hex") }).catch(
    (error) => {
      dummy = undefined
      throw error
    },
  )
  const fallback = await dummy
  const ok = await bounded({
    operation: () => verify(passwordHash ?? fallback, password),
  })
  return Boolean(passwordHash) && ok
}
