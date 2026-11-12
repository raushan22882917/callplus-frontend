"use client"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { PayPalCheckoutButton } from "@/components/billing/paypal-button"

/**
 * How to pay: one button for Razorpay (rupees) and one for PayPal (dollars), side by side.
 * Without PayPal there is only the Razorpay button. One click starts that payment.
 */
export function PaymentChoice({
  paypalEnabled,
  dollars,
  disabled,
  razorpayPending,
  paypalPending,
  onRazorpay,
  onPaypal,
  razorpayLabel,
}: {
  paypalEnabled: boolean
  /** The PayPal total in dollars, already formatted, or "" when there is nothing valid to pay. */
  dollars: string
  disabled: boolean
  razorpayPending: boolean
  paypalPending: boolean
  onRazorpay: () => void
  onPaypal: () => void
  razorpayLabel: string
}) {
  return (
    <div className="space-y-2">
      <div className={paypalEnabled ? "grid gap-2 sm:grid-cols-2" : "grid"}>
        <Button
          type="button"
          className="h-12 w-full rounded-full text-[15px]"
          disabled={disabled || razorpayPending}
          onClick={onRazorpay}
        >
          {razorpayPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
          {razorpayLabel}
        </Button>
        {paypalEnabled ? <PayPalCheckoutButton dollars={dollars} pending={paypalPending} disabled={disabled} onClick={onPaypal} /> : null}
      </div>
      {paypalEnabled ? (
        <p className="text-center text-[12px] text-muted-foreground">PayPal charges in US dollars. You are still billed in rupees on the invoice.</p>
      ) : null}
    </div>
  )
}
