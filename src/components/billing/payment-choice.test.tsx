import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { PaymentChoice } from "./payment-choice"

function setup(over: Partial<React.ComponentProps<typeof PaymentChoice>> = {}) {
  const onRazorpay = vi.fn()
  render(
    <PaymentChoice
      disabled={false}
      razorpayPending={false}
      onRazorpay={onRazorpay}
      razorpayLabel="Pay ₹1,180.00 with Razorpay"
      {...over}
    />,
  )
  return { onRazorpay }
}

describe("PaymentChoice", () => {
  it("shows only a Razorpay button, with no PayPal option", () => {
    setup()
    expect(screen.getByRole("button", { name: "Pay ₹1,180.00 with Razorpay" })).toBeEnabled()
    expect(screen.getAllByRole("button")).toHaveLength(1)
    expect(screen.queryByText(/PayPal/)).not.toBeInTheDocument()
  })

  it("one click starts the payment", async () => {
    const user = userEvent.setup()
    const { onRazorpay } = setup()
    await user.click(screen.getByRole("button", { name: /with Razorpay/ }))
    expect(onRazorpay).toHaveBeenCalledTimes(1)
  })

  it("cannot pay while the details are incomplete", () => {
    setup({ disabled: true })
    expect(screen.getByRole("button", { name: /with Razorpay/ })).toBeDisabled()
  })
})
