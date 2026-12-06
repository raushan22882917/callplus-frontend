import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { PaymentChoice } from "./payment-choice"

function setup(over: Partial<React.ComponentProps<typeof PaymentChoice>> = {}) {
  const onPay = vi.fn()
  render(<PaymentChoice disabled={false} pending={false} onPay={onPay} label="Pay ₹1,180.00 with Razorpay" {...over} />)
  return { onPay }
}

describe("PaymentChoice", () => {
  it("shows only the Razorpay button", () => {
    setup()
    expect(screen.getAllByRole("button")).toHaveLength(1)
    expect(screen.getByRole("button", { name: "Pay ₹1,180.00 with Razorpay" })).toBeEnabled()
  })

  it("one click starts the Razorpay payment", async () => {
    const user = userEvent.setup()
    const { onPay } = setup()
    await user.click(screen.getByRole("button", { name: /with Razorpay/ }))
    expect(onPay).toHaveBeenCalledTimes(1)
  })

  it("cannot pay while the details are incomplete or a payment is starting", () => {
    setup({ disabled: true })
    expect(screen.getByRole("button", { name: /with Razorpay/ })).toBeDisabled()
  })
})
