import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/packs"
import type { PackCatalogue, PackQuote } from "@/lib/api/packs"
import * as walletApi from "@/lib/api/wallet"
import * as razorpay from "@/lib/razorpay"
import { renderWithQuery, signIn } from "@/test/utils"
import { PacksPanel } from "./packs-panel"

vi.mock("@/lib/api/packs", async (orig) => {
  const real = await orig<typeof import("@/lib/api/packs")>()
  return {
    ...real,
    apiGetPackCatalogue: vi.fn(), apiGetPackQuote: vi.fn(), apiGetMyPacks: vi.fn(), apiCreatePackPurchase: vi.fn(),
    apiVerifyPackPurchase: vi.fn(), apiListPackPurchases: vi.fn(), apiGetPackInvoice: vi.fn(),
  }
})
vi.mock("@/lib/api/wallet", async (orig) => {
  const real = await orig<typeof import("@/lib/api/wallet")>()
  return { ...real, apiGetWallet: vi.fn() }
})
vi.mock("@/lib/razorpay", () => ({ openOrderCheckout: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const catalogue = (over: Partial<PackCatalogue> = {}): PackCatalogue => ({
  packs: [
    { code: "call", name: "Call pack", blurb: "AI calls.", allowances: { ai_minutes: 250 }, price_paise: 219_900, gst_paise: 39_582, total_paise: 259_482 },
    { code: "whatsapp", name: "WhatsApp pack", blurb: "WhatsApp.", allowances: { whatsapp_messages: 1000 }, price_paise: 89_900, gst_paise: 16_182, total_paise: 106_082 },
    { code: "email_sms", name: "Email pack", blurb: "Mail.", allowances: { email_messages: 5000 }, price_paise: 79_900, gst_paise: 14_382, total_paise: 94_282 },
  ],
  bundle: { items: ["call", "whatsapp", "email_sms"], name: "All three packs", discount_percent: 10, list_price_paise: 389_700, discount_paise: 38_970, price_paise: 350_730, gst_paise: 63_131, total_paise: 413_861 },
  period_days: 30, gst_percent: 18, can_buy: true, why_not: null, ...over,
})
const quoteFor = (items: string[]): PackQuote =>
  items.length === 3
    ? { items: items as PackQuote["items"], bundle: true, list_price_paise: 389_700, discount_paise: 38_970, price_paise: 350_730, gst_paise: 63_131, total_paise: 413_861, gst_percent: 18, period_days: 30 }
    : { items: items as PackQuote["items"], bundle: false, list_price_paise: 219_900, discount_paise: 0, price_paise: 219_900, gst_paise: 39_582, total_paise: 259_482, gst_percent: 18, period_days: 30 }

function mock(over: Partial<PackCatalogue> = {}) {
  vi.mocked(api.apiGetPackCatalogue).mockResolvedValue(catalogue(over))
  vi.mocked(api.apiGetMyPacks).mockResolvedValue({ on_packs: false, held: {}, meters: [], why_not: null })
  vi.mocked(api.apiListPackPurchases).mockResolvedValue([])
  vi.mocked(api.apiGetPackQuote).mockImplementation(async (items) => quoteFor(items))
  vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
    billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: false,
  } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["billing.manage"])
})

const BUNDLE = ["call", "whatsapp", "email_sms"]
const orderFor = (provider: "razorpay" | "paypal", over = {}) => ({
  purchase_id: "p1", provider, order_id: "order_1", key_id: provider === "razorpay" ? "rzp_test" : null, client_id: null,
  approve_url: provider === "paypal" ? "https://paypal.test/approve" : null, items: BUNDLE as api.PackCode[], bundle: true,
  list_price_paise: 389_700, discount_paise: 38_970, price_paise: 350_730, gst_paise: 63_131, amount_paise: 413_861,
  currency: "INR", paypal_amount: null, paypal_currency: null, ...over,
})

describe("PacksPanel", () => {
  it("shows one plan with all three allowances and one price", async () => {
    mock()
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText("Your plan: calls, WhatsApp and email")).toBeInTheDocument()
    expect(screen.getByText("250 AI call minutes")).toBeInTheDocument()
    expect(screen.getByText("1,000 WhatsApp messages")).toBeInTheDocument()
    expect(screen.getByText("5,000 emails")).toBeInTheDocument()
    expect(screen.getByTestId("plan-price")).toHaveTextContent("₹3,507.30")
    expect(screen.getByText("Save ₹389.70")).toBeInTheDocument()
    // No separate pack cards to pick from.
    expect(screen.queryByText("₹2,199.00")).not.toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: /Buy plan/ })).toHaveLength(1)
  })

  it("prices the whole plan with the server's numbers", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Buy plan" }))
    expect(await screen.findByTestId("pack-total")).toHaveTextContent("₹4,138.61")
    expect(screen.getByText("Plan discount")).toBeInTheDocument()
    expect(api.apiGetPackQuote).toHaveBeenLastCalledWith(BUNDLE, undefined)
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(screen.queryByTestId("pack-total")).not.toBeInTheDocument()
  })

  it("orders the plan, opens checkout and confirms the payment, sending no amount", async () => {
    mock()
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue(orderFor("razorpay"))
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue({ paymentId: "pay_1", signature: "sig" })
    vi.mocked(api.apiVerifyPackPurchase).mockResolvedValue({ status: "paid", invoice_number: "CPK/26-27/000001", held: {} })
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Buy plan" }))
    await user.click(await screen.findByRole("button", { name: /^Pay ₹/ }))
    await waitFor(() => expect(api.apiVerifyPackPurchase).toHaveBeenCalledWith("p1", "pay_1", "sig"))
    const sent = vi.mocked(api.apiCreatePackPurchase).mock.calls[0][0]
    expect(sent).toEqual({ items: BUNDLE, provider: "razorpay", billing_name: "Demo Pvt Ltd", gstin: null })
    expect(Object.keys(sent)).not.toContain("amount_paise")
    expect(razorpay.openOrderCheckout).toHaveBeenCalledWith(expect.objectContaining({ orderId: "order_1", amountPaise: 413_861 }))
  })

  it("pays with PayPal when it is on", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: true, paypal_inr_per_usd: 94,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue(orderFor("paypal"))
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText(/Click Buy plan/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Pay with PayPal/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Buy plan" }))
    expect(await screen.findByRole("button", { name: "Pay ₹4,138.61 with Razorpay" })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: /Pay with PayPal \$/ }))
    await waitFor(() =>
      expect(api.apiCreatePackPurchase).toHaveBeenCalledWith({ items: BUNDLE, provider: "paypal", billing_name: "Demo Pvt Ltd", gstin: null }),
    )
    expect(razorpay.openOrderCheckout).not.toHaveBeenCalled()
  })

  it("shows the plan price and the total in dollars as well as rupees", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: false, paypal_inr_per_usd: 88,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText("PayPal $43.72")).toBeInTheDocument() // ₹3,507.30
    expect(screen.getByText(/cover PayPal’s charges/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Buy plan" }))
    expect(await screen.findByTestId("pack-total-usd")).toHaveTextContent("PayPal $")
  })

  it("leaves dollars out rather than guessing when the exchange rate is unknown", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: false, paypal_inr_per_usd: 0,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByTestId("plan-price")).toBeInTheDocument()
    expect(screen.queryByText(/PayPal \$/)).not.toBeInTheDocument()
  })

  it("keeps the invoice name to one line once it is saved, and lets it be edited", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Buy plan" }))
    expect(await screen.findByText("Demo Pvt Ltd")).toBeInTheDocument()
    expect(screen.queryByLabelText("Name on the invoice")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(screen.getByLabelText("Name on the invoice")).toHaveValue("Demo Pvt Ltd")
  })

  it("does not confirm anything when the buyer closes the payment window", async () => {
    mock()
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue(orderFor("razorpay", { purchase_id: "p2" }))
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue(null)
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Buy plan" }))
    await user.click(await screen.findByRole("button", { name: /^Pay ₹/ }))
    await waitFor(() => expect(razorpay.openOrderCheckout).toHaveBeenCalled())
    expect(api.apiVerifyPackPurchase).not.toHaveBeenCalled()
  })

  it("shows when the plan ends and how much of each part is used, and offers to renew", async () => {
    mock()
    const held = { expires_at: "2026-12-10T00:00:00Z", started_at: "2026-11-10T00:00:00Z" }
    vi.mocked(api.apiGetMyPacks).mockResolvedValue({
      on_packs: true, why_not: null,
      held: { call: held, whatsapp: { ...held, expires_at: "2026-12-08T00:00:00Z" }, email_sms: held },
      meters: [{ key: "whatsapp_messages", label: "WhatsApp messages", unit: "msg", used: 400, limit: 1000, remaining: 600, percent: 40, period: "pack", pack: "whatsapp", expires_at: "2026-12-08T00:00:00Z" }],
    })
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText(/Active until 8 Dec 2026/)).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "WhatsApp messages" })).toHaveAttribute("aria-valuenow", "40")
    expect(screen.getByRole("button", { name: "Renew plan" })).toBeInTheDocument()
  })

  it("explains why the plan cannot be bought and blocks buying", async () => {
    mock({ can_buy: false, why_not: "Your workspace has unlimited legacy access. Contact support to move to packs." })
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText(/unlimited legacy access/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Buy plan" })).toBeDisabled()
  })

  it("shows nothing to a user without billing permission", () => {
    signIn("AGENT", [])
    mock()
    const { container } = renderWithQuery(<PacksPanel />)
    expect(container).toBeEmptyDOMElement()
    expect(api.apiGetPackCatalogue).not.toHaveBeenCalled()
  })
})
