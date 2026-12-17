export function nameKeyFor({ name }: { name: string }) {
  return name.trim().normalize("NFC").toLowerCase()
}
