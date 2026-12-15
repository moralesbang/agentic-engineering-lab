import type { ComponentProps } from "react"

export function Skeleton({
  className,
}: Pick<ComponentProps<"span">, "className">) {
  return (
    <span
      aria-hidden="true"
      className={`block rounded-md bg-slate-200 motion-safe:animate-pulse ${className}`}
    />
  )
}
