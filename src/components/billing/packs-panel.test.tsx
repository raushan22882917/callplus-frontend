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
    { code: "email_sms", name: "Email + SMS pack", blurb: "Mail.", allowances: { email_messages: 3000, sms_messages: 500 }, price_paise: 44_900, gst_paise: 8_082, total_paise: 52_982 },
  ],
  bundle: { items: ["call", "whatsapp", "email_sms"], name: "All three packs", discount_percent: 10, list_price_paise: 354_700, discount_paise: 35_470, price_paise: 319_230, gst_paise: 57_461, total_paise: 376_691 },
  period_days: 30, gst_percent: 18, can_buy: true, why_not: null, ...over,
})
const quoteFor = (items: string[]): PackQuote =>
  items.length === 3
    ? { items: items as PackQuote["items"], bundle: true, list_price_paise: 354_700, discount_paise: 35_470, price_paise: 319_230, gst_paise: 57_461, total_paise: 376_691, gst_percent: 18, period_days: 30 }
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

describe("PacksPanel", () => {
  it("shows the three packs with their price and allowance", async () => {
    mock()
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText("Call pack")).toBeInTheDocument()
    expect(screen.getByText("250 AI call minutes")).toBeInTheDocument()
    expect(screen.getByText("1,000 WhatsApp messages")).toBeInTheDocument()
    expect(screen.getByText("3,000 emails")).toBeInTheDocument()
    expect(screen.getByText("₹2,199.00")).toBeInTheDocument()
  })

  it("prices one pack, then all three as the bundle, using the server's numbers", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Choose Call pack" }))
    expect(await screen.findByTestId("pack-total")).toHaveTextContent("₹2,594.82")
    expect(screen.queryByText("Bundle discount")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /All three: save ₹354.70/ }))
    await waitFor(() => expect(screen.getByTestId("pack-total")).toHaveTextContent("₹3,766.91"))
    expect(screen.getByText("Bundle discount")).toBeInTheDocument()
    expect(api.apiGetPackQuote).toHaveBeenLastCalledWith(["call", "whatsapp", "email_sms"], undefined)
  })

  it("orders, opens checkout and confirms the payment, sending no amount", async () => {
    mock()
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue({
      purchase_id: "p1", provider: "razorpay", order_id: "order_1", key_id: "rzp_test", client_id: null, approve_url: null,
      items: ["whatsapp"], bundle: false, list_price_paise: 89_900, discount_paise: 0, price_paise: 89_900,
      gst_paise: 16_182, amount_paise: 106_082, currency: "INR", paypal_amount: null, paypal_currency: null,
    })
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue({ paymentId: "pay_1", signature: "sig" })
    vi.mocked(api.apiVerifyPackPurchase).mockResolvedValue({ status: "paid", invoice_number: "CPK/26-27/000001", held: {} })
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Choose WhatsApp pack" }))
    await user.click(await screen.findByRole("button", { name: /^Pay ₹/ }))
    await waitFor(() => expect(api.apiVerifyPackPurchase).toHaveBeenCalledWith("p1", "pay_1", "sig"))
    const sent = vi.mocked(api.apiCreatePackPurchase).mock.calls[0][0]
    expect(sent).toEqual({ items: ["whatsapp"], provider: "razorpay", billing_name: "Demo Pvt Ltd", gstin: null })
    expect(Object.keys(sent)).not.toContain("amount_paise")
    expect(razorpay.openOrderCheckout).toHaveBeenCalledWith(expect.objectContaining({ orderId: "order_1", amountPaise: 106_082 }))
  })

  it("shows both pay buttons when PayPal is on, and PayPal buys with provider paypal", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: true, paypal_inr_per_usd: 94,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue({
      purchase_id: "p3", provider: "paypal", order_id: "pp_1", key_id: null, client_id: "c", approve_url: "https://paypal.test/approve",
      items: ["call"], bundle: false, list_price_paise: 219_900, discount_paise: 0, price_paise: 219_900, gst_paise: 39_582,
      amount_paise: 259_482, currency: "INR", paypal_amount: "26.37", paypal_currency: "USD",
    })
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    // Before anything is chosen both buttons are there, but off.
    expect(await screen.findByText(/Choose a pack above/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Pay with Razorpay/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Pay with PayPal/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Choose Call pack" }))
    expect(await screen.findByRole("button", { name: "Pay ₹2,594.82 with Razorpay" })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: /Pay with PayPal \$30\.40/ }))
    await waitFor(() =>
      expect(api.apiCreatePackPurchase).toHaveBeenCalledWith({ items: ["call"], provider: "paypal", billing_name: "Demo Pvt Ltd", gstin: null }),
    )
    expect(razorpay.openOrderCheckout).not.toHaveBeenCalled()
  })

  it("shows every price in dollars as well as rupees, and the total in both", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: false, paypal_inr_per_usd: 88,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText("PayPal $27.55")).toBeInTheDocument() // Call, ₹2,199
    expect(screen.getByText("PayPal $11.49")).toBeInTheDocument() // WhatsApp, ₹899
    expect(screen.getByText("PayPal $5.93")).toBeInTheDocument() // Email + SMS, ₹449
    expect(screen.getByText("PayPal $39.82")).toBeInTheDocument() // the bundle, ₹3,192.30
    expect(screen.getByText(/cover PayPal’s charges/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Choose Call pack" }))
    expect(await screen.findByTestId("pack-total")).toHaveTextContent("₹2,594.82")
    expect(screen.getByTestId("pack-total-usd")).toHaveTextContent("PayPal $32.44")
  })

  it("leaves dollars out rather than guessing when the exchange rate is unknown", async () => {
    mock()
    vi.mocked(walletApi.apiGetWallet).mockResolvedValue({
      billing_profile: { billing_name: "Demo Pvt Ltd", gstin: null, state_code: null }, paypal_enabled: false, paypal_inr_per_usd: 0,
    } as unknown as Awaited<ReturnType<typeof walletApi.apiGetWallet>>)
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText("₹2,199.00")).toBeInTheDocument()
    expect(screen.queryByText(/PayPal \$/)).not.toBeInTheDocument()
    expect(screen.queryByText(/= \$1 today/)).not.toBeInTheDocument()
  })

  it("keeps the invoice name to one line once it is saved, and lets it be edited", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Choose Call pack" }))
    expect(await screen.findByText("Demo Pvt Ltd")).toBeInTheDocument()
    expect(screen.queryByLabelText("Name on the invoice")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(screen.getByLabelText("Name on the invoice")).toHaveValue("Demo Pvt Ltd")
  })

  it("does not confirm anything when the buyer closes the payment window", async () => {
    mock()
    vi.mocked(api.apiCreatePackPurchase).mockResolvedValue({
      purchase_id: "p2", provider: "razorpay", order_id: "order_2", key_id: "k", client_id: null, approve_url: null, items: ["call"],
      bundle: false, list_price_paise: 1, discount_paise: 0, price_paise: 1, gst_paise: 0, amount_paise: 1, currency: "INR",
      paypal_amount: null, paypal_currency: null,
    })
    vi.mocked(razorpay.openOrderCheckout).mockResolvedValue(null)
    const user = userEvent.setup()
    renderWithQuery(<PacksPanel />)
    await user.click(await screen.findByRole("button", { name: "Choose Call pack" }))
    await user.click(await screen.findByRole("button", { name: /^Pay ₹/ }))
    await waitFor(() => expect(razorpay.openOrderCheckout).toHaveBeenCalled())
    expect(api.apiVerifyPackPurchase).not.toHaveBeenCalled()
  })

  it("shows when a held pack ends and how much of it is used, and offers to renew it", async () => {
    mock()
    vi.mocked(api.apiGetMyPacks).mockResolvedValue({
      on_packs: true, why_not: null,
      held: { whatsapp: { expires_at: "2026-12-10T00:00:00Z", started_at: "2026-11-10T00:00:00Z" } },
      meters: [{ key: "whatsapp_messages", label: "WhatsApp messages", unit: "msg", used: 400, limit: 1000, remaining: 600, percent: 40, period: "pack", pack: "whatsapp", expires_at: "2026-12-10T00:00:00Z" }],
    })
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText(/Active until/)).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "WhatsApp messages" })).toHaveAttribute("aria-valuenow", "40")
    expect(screen.getByRole("button", { name: "Renew WhatsApp pack" })).toBeInTheDocument()
  })

  it("explains why packs cannot be bought on another plan and blocks choosing", async () => {
    mock({ can_buy: false, why_not: "You are on the Starter plan. Cancel it before buying packs." })
    renderWithQuery(<PacksPanel />)
    expect(await screen.findByText(/You are on the Starter plan/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Choose Call pack" })).toBeDisabled()
  })

  it("shows nothing to a user without billing permission", () => {
    signIn("AGENT", [])
    mock()
    const { container } = renderWithQuery(<PacksPanel />)
    expect(container).toBeEmptyDOMElement()
    expect(api.apiGetPackCatalogue).not.toHaveBeenCalled()
  })
})
