import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { PaymentChoice } from "./payment-choice"

function setup(over: Partial<React.ComponentProps<typeof PaymentChoice>> = {}) {
  const onRazorpay = vi.fn()
  const onPaypal = vi.fn()
  render(
    <PaymentChoice
      paypalEnabled
      dollars="$12.55"
      disabled={false}
      razorpayPending={false}
      paypalPending={false}
      onRazorpay={onRazorpay}
      onPaypal={onPaypal}
      razorpayLabel="Pay ₹1,180.00 with Razorpay"
      {...over}
    />,
  )
  return { onRazorpay, onPaypal }
}

describe("PaymentChoice", () => {
  it("shows a Razorpay button and a PayPal button together", () => {
    setup()
    expect(screen.getByRole("button", { name: "Pay ₹1,180.00 with Razorpay" })).toBeEnabled()
    expect(screen.getByRole("button", { name: /Pay with PayPal \$12.55/ })).toBeEnabled()
  })

  it("one click on a button starts that payment and only that one", async () => {
    const user = userEvent.setup()
    const { onRazorpay, onPaypal } = setup()
    await user.click(screen.getByRole("button", { name: /Pay with PayPal/ }))
    expect(onPaypal).toHaveBeenCalledTimes(1)
    expect(onRazorpay).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: /with Razorpay/ }))
    expect(onRazorpay).toHaveBeenCalledTimes(1)
    expect(onPaypal).toHaveBeenCalledTimes(1)
  })

  it("has only the Razorpay button when PayPal is off", () => {
    setup({ paypalEnabled: false })
    expect(screen.queryByRole("button", { name: /PayPal/ })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /with Razorpay/ })).toBeEnabled()
  })

  it("cannot pay either way while the details are incomplete", () => {
    setup({ disabled: true })
    expect(screen.getByRole("button", { name: /with Razorpay/ })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Pay with PayPal/ })).toBeDisabled()
  })
})
