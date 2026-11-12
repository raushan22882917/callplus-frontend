"use client"

import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/** The gold PayPal checkout button. The wordmark is the PayPal blue pair, on the gold pill PayPal uses. */
export function PayPalCheckoutButton({
  dollars,
  pending = false,
  disabled = false,
  onClick,
  className,
}: {
  dollars?: string
  pending?: boolean
  disabled?: boolean
  onClick?: () => void
  className?: string
}) {
  const label = dollars ? `Pay with PayPal ${dollars}` : "Pay with PayPal"
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || pending}
      aria-label={label}
      className={cn(
        "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#ffc439] px-5 text-[15px] font-semibold text-[#003087] shadow-[0_1px_0_rgba(0,0,0,0.12)] transition-colors hover:bg-[#f5b800] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {pending ? <Spinner className="h-4 w-4" /> : null}
      <span>Pay with</span>
      <span className="text-[20px] font-extrabold italic leading-none tracking-[-0.03em]" aria-hidden>
        <span className="text-[#003087]">Pay</span>
        <span className="text-[#009cde]">Pal</span>
      </span>
      {dollars ? <span className="tabular-nums text-[#001c64]">{dollars}</span> : null}
    </button>
  )
}
