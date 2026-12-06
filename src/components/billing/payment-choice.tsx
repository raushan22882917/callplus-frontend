"use client"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

/** The one pay button: Razorpay, in rupees. One click starts the payment. */
export function PaymentChoice({
  disabled,
  pending,
  onPay,
  label,
}: {
  disabled: boolean
  pending: boolean
  onPay: () => void
  label: string
}) {
  return (
    <Button type="button" className="h-12 w-full rounded-full text-[15px]" disabled={disabled || pending} onClick={onPay}>
      {pending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
      {label}
    </Button>
  )
}
