"use client"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/** The pay button. Razorpay (rupees) is the only way to pay, so there is nothing to choose. */
export function PaymentChoice({
  disabled,
  razorpayPending,
  onRazorpay,
  razorpayLabel,
}: {
  disabled: boolean
  razorpayPending: boolean
  onRazorpay: () => void
  razorpayLabel: string
}) {
  return (
    <div className="grid">
      <Button
        type="button"
        className="h-12 w-full rounded-full text-[15px]"
        disabled={disabled || razorpayPending}
        onClick={onRazorpay}
      >
        {razorpayPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
        {razorpayLabel}
      </Button>
    </div>
  )
}
