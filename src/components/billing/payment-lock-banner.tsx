"use client"

import { useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"

/** Shown on the billing page when the server sent the person here because the
 *  workspace has not paid yet (the API answers 402 "payment_required"). */
const noSubscribe = () => () => {}

export function PaymentLockBanner() {
  const pathname = usePathname()
  // The query string is read on the client only; the server render shows nothing.
  const search = useSyncExternalStore(
    noSubscribe,
    () => window.location.search,
    () => ""
  )
  const locked =
    pathname?.startsWith("/billing") === true && new URLSearchParams(search).get("locked") === "1"

  if (!locked) return null
  return (
    <div
      role="alert"
      className="mx-4 mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
    >
      <p className="font-medium">Payment needed to use CallPlus</p>
      <p className="mt-1">
        Choose a plan, buy a pack or top up your wallet below. Calls, agents, campaigns and every
        other feature unlock as soon as your payment goes through.
      </p>
    </div>
  )
}
