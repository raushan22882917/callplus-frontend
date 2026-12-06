import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import * as packs from "@/lib/api/packs"
import * as wallet from "@/lib/api/wallet"
import { renderWithQuery, signIn } from "@/test/utils"
import { InvoiceList } from "./invoice-list"

vi.mock("@/lib/api/endpoints", async (orig) => {
  const real = await orig<typeof import("@/lib/api/endpoints")>()
  return { ...real, apiGetBillingInvoices: vi.fn(), apiCheckoutInvoice: vi.fn(), apiConfirmInvoice: vi.fn() }
})
vi.mock("@/lib/api/packs", async (orig) => {
  const real = await orig<typeof import("@/lib/api/packs")>()
  return { ...real, apiListPackPurchases: vi.fn(), apiGetPackInvoice: vi.fn() }
})
vi.mock("@/lib/api/wallet", async (orig) => {
  const real = await orig<typeof import("@/lib/api/wallet")>()
  return { ...real, apiListWalletTopups: vi.fn(), apiGetTopupInvoice: vi.fn() }
})
vi.mock("@/lib/razorpay", () => ({ openOrderCheckout: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const purchase = (over: Partial<packs.PackPurchase> = {}): packs.PackPurchase => ({
  id: "pk1", status: "paid", provider: "razorpay", items: ["call", "whatsapp"], bundle: false, amount_paise: 399_800, discount_paise: 0,
  total_paise: 471_764, invoice_number: "CPK/26-27/000001", paid_at: "2026-11-10T10:00:00Z", created_at: "2026-11-10T09:59:00Z", ...over,
})

function mock({ purchases = [purchase()], topups = [] as wallet.WalletTopup[], invoices = [] as Awaited<ReturnType<typeof endpoints.apiGetBillingInvoices>> } = {}) {
  vi.mocked(packs.apiListPackPurchases).mockResolvedValue(purchases)
  vi.mocked(wallet.apiListWalletTopups).mockResolvedValue(topups)
  vi.mocked(endpoints.apiGetBillingInvoices).mockResolvedValue(invoices)
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["billing.manage"])
})

describe("InvoiceList", () => {
  it("lists a paid pack with its date, total and invoice number", async () => {
    mock()
    renderWithQuery(<InvoiceList />)
    expect(await screen.findByText("Call + WhatsApp packs")).toBeInTheDocument()
    expect(screen.getByText("₹4,717.64")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Open invoice CPK/26-27/000001" })).toBeInTheDocument()
  })

  it("leaves out orders that were never paid", async () => {
    mock({ purchases: [purchase(), purchase({ id: "pk2", status: "created", items: ["email_sms"], invoice_number: null, paid_at: null })] })
    renderWithQuery(<InvoiceList />)
    await screen.findByText("Call + WhatsApp packs")
    expect(screen.queryByText("Email pack")).not.toBeInTheDocument()
  })

  it("puts packs, wallet credit and plan invoices in one list, newest first", async () => {
    mock({
      purchases: [purchase({ paid_at: "2026-11-01T10:00:00Z" })],
      topups: [{ id: "t1", status: "paid", amount_paise: 100_000, total_paise: 118_000, invoice_number: "CP/26-27/000007", inbound_rate_paise: 450, outbound_rate_paise: 800, paid_at: "2026-11-05T10:00:00Z", created_at: "2026-11-05T09:00:00Z" }],
      invoices: [{ id: "abcdef123456", subscription_id: "s1", amount_paise: 99_900, currency: "INR", status: "pending", issued_at: "2026-11-08T10:00:00Z", paid_at: null }],
    })
    renderWithQuery(<InvoiceList />)
    await screen.findByText("Call + WhatsApp packs")
    const titles = screen.getAllByRole("listitem").map((li) => li.textContent ?? "")
    expect(titles[0]).toContain("Plan invoice #abcdef12")
    expect(titles[1]).toContain("Wallet credit ₹1,000.00")
    expect(titles[2]).toContain("Call + WhatsApp packs")
  })

  it("offers to pay a plan invoice that is still open", async () => {
    mock({
      purchases: [],
      invoices: [{ id: "abcdef123456", subscription_id: "s1", amount_paise: 99_900, currency: "INR", status: "pending", issued_at: "2026-11-08T10:00:00Z", paid_at: null }],
    })
    renderWithQuery(<InvoiceList />)
    expect(await screen.findByRole("button", { name: /Pay ₹999.00 with Razorpay/ })).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: /^Pay / })).toHaveLength(1)
    expect(screen.queryByText(/PayPal/)).not.toBeInTheDocument()
  })

  it("still lists a pack and a top-up paid through a gateway that is no longer offered", async () => {
    mock({
      purchases: [purchase({ provider: "paypal" })],
      topups: [{ id: "t9", status: "paid", provider: "paypal", charged_cents: 5012, amount_paise: 100_000, total_paise: 118_000, invoice_number: "CP/26-27/000009", inbound_rate_paise: 450, outbound_rate_paise: 800, paid_at: "2026-11-05T10:00:00Z", created_at: "2026-11-05T09:00:00Z" }],
    })
    renderWithQuery(<InvoiceList />)
    expect(await screen.findByText("Call + WhatsApp packs")).toBeInTheDocument()
    expect(screen.getByText("Wallet credit ₹1,000.00")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Open invoice CP/26-27/000009" })).toBeInTheDocument()
  })

  it("opens the invoice in a new window", async () => {
    mock()
    vi.mocked(packs.apiGetPackInvoice).mockResolvedValue("<html>invoice</html>")
    const open = vi.spyOn(window, "open").mockReturnValue(null)
    URL.createObjectURL = vi.fn(() => "blob:x")
    URL.revokeObjectURL = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<InvoiceList />)
    await user.click(await screen.findByRole("button", { name: /Open invoice CPK/ }))
    await waitFor(() => expect(open).toHaveBeenCalled())
    expect(packs.apiGetPackInvoice).toHaveBeenCalledWith("pk1")
    open.mockRestore()
  })

  it("says so when there are no invoices yet", async () => {
    mock({ purchases: [] })
    renderWithQuery(<InvoiceList />)
    expect(await screen.findByText("No invoices yet")).toBeInTheDocument()
  })

  it("shows nothing without billing permission", () => {
    signIn("AGENT", [])
    mock()
    const { container } = renderWithQuery(<InvoiceList />)
    expect(container).toBeEmptyDOMElement()
  })
})
