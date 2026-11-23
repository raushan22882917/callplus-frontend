import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/wallet"
import type { WalletSummary } from "@/lib/api/wallet"
import * as razorpay from "@/lib/razorpay"
import { renderWithQuery, signIn } from "@/test/utils"
import { toast } from "sonner"
import { WalletPanel } from "./wallet-panel"

vi.mock("@/lib/api/wallet", async (orig) => {
  const real = await orig<typeof import("@/lib/api/wallet")>()
  return {
    ...real,
    apiGetWallet: vi.fn(), apiSaveBillingProfile: vi.fn(), apiCreateTopup: vi.fn(), apiVerifyTopup: vi.fn(),
    apiListWalletTransactions: vi.fn(), apiListWalletTopups: vi.fn(), apiGetTopupInvoice: vi.fn(),
  }
})
vi.mock("@/lib/razorpay", () => ({ openOrderCheckout: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const summary = (over: Partial<WalletSummary> = {}): WalletSummary => ({
  balance_paise: 100_000, low: false, active: true, inbound_rate_paise: 450, outbound_rate_paise: 800,
  minutes_left_inbound: 222, minutes_left_outbound: 125, whatsapp_message_paise: 150, sms_paise: 75, gst_percent: 18,
  min_topup_paise: 10_000, max_topup_paise: 5_000_000,
  rate_table: [
    { from_paise: 10_000, to_paise: 99_900, inbound_paise: 500, outbound_paise: 900 },
    { from_paise: 100_000, to_paise: 499_900, inbound_paise: 450, outbound_paise: 800 },
    { from_paise: 500_000, to_paise: 1_999_900, inbound_paise: 400, outbound_paise: 750 },
    { from_paise: 2_000_000, to_paise: 5_000_000, inbound_paise: 350, outbound_paise: 700 },
  ],
  can_topup: true, cannot_topup_reason: null,
  billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, ...over,
})

function mock(over: Partial<WalletSummary> = {}) {
  vi.mocked(api.apiGetWallet).mockResolvedValue(summary(over))
  vi.mocked(api.apiListWalletTransactions).mockResolvedValue([])
  vi.mocked(api.apiListWalletTopups).mockResolvedValue([])
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["billing.manage"])
})

describe("WalletPanel", () => {
  it("shows the balance and how many minutes it buys", async () => {
    mock()
    renderWithQuery(<WalletPanel />)
    expect(await screen.findByTestId("wallet-balance")).toHaveTextContent("₹1,000.00")
    expect(screen.getByText(/about 222 min inbound or 125 min outbound/)).toBeInTheDocument()
  })

  it("previews the rate and the GST before paying", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    await user.click(screen.getByRole("button", { name: "₹5,000" }))
    const preview = screen.getByTestId("wallet-preview")
    expect(preview).toHaveTextContent("₹4/min inbound, ₹7.5/min outbound")
    expect(preview).toHaveTextContent("₹5,900.00")
    expect(preview).toHaveTextContent("GST 18%")
    expect(preview).toHaveTextContent("₹900.00")
    expect(screen.getByRole("button", { name: /Pay ₹5,900/ })).toBeEnabled()
  })

  it("won't let you top up outside the allowed amounts", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    const input = await screen.findByLabelText("Credit to add (₹)")
    await user.clear(input)
    await user.type(input, "50")
    expect(screen.getByRole("alert")).toHaveTextContent("Enter an amount from ₹100 to ₹50,000")
    expect(screen.getByRole("button", { name: /^Pay$/ })).toBeDisabled()
    await user.clear(input)
    await user.type(input, "60000")
    expect(screen.getByRole("button", { name: /^Pay$/ })).toBeDisabled()
  })

  it("runs the whole payment: order, Razorpay, then the server confirms", async () => {
    mock()
    vi.mocked(api.apiCreateTopup).mockResolvedValue({
      topup_id: "t1", order_id: "order_1", key_id: "rzp_key", amount_paise: 118_000, credit_paise: 100_000, gst_paise: 18_000,
      inbound_rate_paise: 450, outbound_rate_paise: 800, currency: "INR",
    })
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue({ paymentId: "pay_1", signature: "sig_1" })
    vi.mocked(api.apiVerifyTopup).mockResolvedValue(summary({ balance_paise: 200_000 }))
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    await user.click(screen.getByRole("button", { name: /Pay ₹1,180/ }))
    await waitFor(() => expect(api.apiVerifyTopup).toHaveBeenCalledWith("t1", "pay_1", "sig_1"))
    expect(api.apiCreateTopup).toHaveBeenCalledWith(1000)
    expect(razorpay.openOrderCheckout).toHaveBeenCalledWith(expect.objectContaining({ keyId: "rzp_key", orderId: "order_1", amountPaise: 118_000 }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Wallet topped up", expect.anything()))
  })

  it("shows both pay buttons, and PayPal creates a PayPal order", async () => {
    mock({ paypal_enabled: true, paypal_inr_per_usd: 94 })
    vi.mocked(api.apiCreateTopup).mockResolvedValue({
      topup_id: "t3", order_id: "pp_1", key_id: null, amount_paise: 118_000, credit_paise: 100_000, gst_paise: 18_000,
      inbound_rate_paise: 450, outbound_rate_paise: 800, currency: "INR", approve_url: "https://paypal.test/approve",
    } as never)
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    expect(screen.getByRole("button", { name: /Pay ₹1,180/ })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: /Pay with PayPal \$14\.03/ }))
    await waitFor(() => expect(api.apiCreateTopup).toHaveBeenCalledWith(1000, "paypal"))
    expect(razorpay.openOrderCheckout).not.toHaveBeenCalled()
  })

  it("has only the Razorpay pay button without PayPal, and no rate for calls outside India", async () => {
    mock({
      price_card: {
        credit_paise: 100,
        india: [{ id: "outbound", label: "You call an Indian mobile", paise: 800, unit: "minute" }],
        messages: [{ id: "whatsapp", label: "WhatsApp", paise: 150, unit: "message" }],
      },
    })
    const { container } = renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    expect(screen.getByRole("button", { name: /Pay ₹1,180/ })).toBeEnabled()
    expect(screen.queryByRole("button", { name: /PayPal/ })).not.toBeInTheDocument()
    expect(container).not.toHaveTextContent(/outside India/i)
  })

  it("does nothing more if the payment window is closed", async () => {
    mock()
    vi.mocked(api.apiCreateTopup).mockResolvedValue({
      topup_id: "t2", order_id: "order_2", key_id: "k", amount_paise: 118_000, credit_paise: 100_000, gst_paise: 18_000,
      inbound_rate_paise: 450, outbound_rate_paise: 800, currency: "INR",
    })
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue(null)
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    await user.click(screen.getByRole("button", { name: /^Pay / }))
    await waitFor(() => expect(razorpay.openOrderCheckout).toHaveBeenCalled())
    expect(api.apiVerifyTopup).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it("reports a failure from the server", async () => {
    mock()
    vi.mocked(api.apiCreateTopup).mockRejectedValue(new Error("Razorpay is not configured"))
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    await user.click(screen.getByRole("button", { name: /^Pay / }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe("Top-up failed")
  })

  it("asks for billing details first and saves them", async () => {
    mock({ billing_profile: { billing_name: null, gstin: null, state_code: null } })
    vi.mocked(api.apiSaveBillingProfile).mockResolvedValue(summary())
    const user = userEvent.setup()
    renderWithQuery(<WalletPanel />)
    await screen.findByTestId("wallet-balance")
    expect(screen.getByRole("button", { name: /^Pay / })).toBeDisabled()
    expect(screen.getByText("Add a name before you can pay.")).toBeInTheDocument()
    await user.type(screen.getByLabelText("Name on the invoice"), "Demo Pvt Ltd")
    expect(screen.getByRole("button", { name: /^Pay / })).toBeEnabled()
    await user.type(screen.getByLabelText("GSTIN (optional)"), "27aapfu0939f1zv")
    await user.click(screen.getByRole("button", { name: "Save" }))
    await waitFor(() => expect(api.apiSaveBillingProfile).toHaveBeenCalledWith({ billing_name: "Demo Pvt Ltd", gstin: "27AAPFU0939F1ZV" }))
  })

  it("warns when the balance is low or gone", async () => {
    mock({ balance_paise: 0, low: true, minutes_left_inbound: 0, minutes_left_outbound: 0 })
    renderWithQuery(<WalletPanel />)
    expect(await screen.findByRole("alert")).toHaveTextContent("calls and messages are paused")
  })

  it("explains why a plan workspace cannot top up", async () => {
    mock({ can_topup: false, cannot_topup_reason: "You are on the Growth plan, which includes its own minutes." })
    renderWithQuery(<WalletPanel />)
    expect(await screen.findByText(/You are on the Growth plan/)).toBeInTheDocument()
    expect(screen.queryByLabelText("Credit to add (₹)")).not.toBeInTheDocument()
  })

  it("lists top-ups with invoices and the activity ledger", async () => {
    mock()
    vi.mocked(api.apiListWalletTopups).mockResolvedValue([
      { id: "t1", status: "paid", amount_paise: 100_000, total_paise: 118_000, invoice_number: "CP/26-27/000001",
        inbound_rate_paise: 450, outbound_rate_paise: 800, paid_at: "2026-10-24T05:00:00Z", created_at: "2026-10-24T05:00:00Z" },
    ])
    vi.mocked(api.apiListWalletTransactions).mockResolvedValue([
      { id: "x1", kind: "call", amount_paise: -900, balance_after_paise: 99_100, description: "Inbound call, 2 min", created_at: "2026-10-24T06:00:00Z" },
      { id: "x2", kind: "topup", amount_paise: 100_000, balance_after_paise: 100_000, description: "Top-up", created_at: "2026-10-24T05:00:00Z" },
    ])
    renderWithQuery(<WalletPanel />)
    expect(await screen.findByRole("button", { name: /Open invoice CP\/26-27\/000001/ })).toBeInTheDocument()
    const activity = screen.getByText("Inbound call, 2 min").closest("li") as HTMLElement
    expect(within(activity).getByText("−₹9.00")).toBeInTheDocument()
    expect(screen.getByText("+₹1,000.00")).toBeInTheDocument()
  })

  it("renders nothing without billing permission", () => {
    signIn("AGENT", [])
    mock()
    const { container } = renderWithQuery(<WalletPanel />)
    expect(container).toBeEmptyDOMElement()
    expect(api.apiGetWallet).not.toHaveBeenCalled()
  })
})
