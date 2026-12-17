import type { RetryProps } from "./RetryNotice.props"
export function RetryNotice({ seconds }: RetryProps) {
  return (
    <p role="alert" className="my-2 text-sm text-amber-900">
      Attempt limit reached.{" "}
      {seconds ? (
        <span aria-live="off">Try again in {seconds} seconds.</span>
      ) : (
        "You can retry now."
      )}
    </p>
  )
}
