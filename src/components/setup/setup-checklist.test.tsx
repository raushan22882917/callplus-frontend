import { screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import * as health from "@/lib/api/connection-health"
import * as knowledge from "@/lib/api/knowledge"
import * as mailbox from "@/lib/api/mailbox"
import * as packs from "@/lib/api/packs"
import * as postCall from "@/lib/api/post-call"
import * as wallet from "@/lib/api/wallet"
import * as templates from "@/lib/api/whatsapp-templates"
import { renderWithQuery, signIn } from "@/test/utils"
import { SetupChecklist } from "./setup-checklist"
import { billingStatus, templatesStatus, whatsappStatus } from "./setup-steps"

vi.mock("@/lib/api/endpoints")
vi.mock("@/lib/api/connection-health")
vi.mock("@/lib/api/knowledge")
vi.mock("@/lib/api/mailbox")
vi.mock("@/lib/api/packs")
vi.mock("@/lib/api/post-call")
vi.mock("@/lib/api/wallet")
vi.mock("@/lib/api/whatsapp-templates")

/* eslint-disable @typescript-eslint/no-explicit-any */
const wa = { id: "w1", phone_number_id: "p", waba_id: "b", display_phone_number: "+91 70334 46606", ai_agent_id: null, created_at: "" }

function mockAll() {
  vi.mocked(endpoints.apiGetTenantMe).mockResolvedValue({ name: "CallPlus", industry: "Software", timezone: "Asia/Kolkata" } as any)
  vi.mocked(endpoints.apiGetAIAgents).mockResolvedValue([{ name: "CallPlus Assistant", language: "en-IN", status: "active" }] as any)
  vi.mocked(endpoints.apiGetPhoneNumbers).mockResolvedValue([{ e164_number: "+918064264631", ai_agent_id: "a1" }] as any)
  vi.mocked(knowledge.apiListKnowledgeDocuments).mockResolvedValue([])
  vi.mocked(endpoints.apiGetWhatsAppAccounts).mockResolvedValue([wa])
  vi.mocked(health.apiGetConnectionHealth).mockResolvedValue({ checked_at: "", cached: false, results: [{ id: "whatsapp:w1", state: "working", message: "ok", checked_at: "" }] })
  vi.mocked(templates.apiListTemplates).mockResolvedValue([{ status: "PENDING" }, { status: "PENDING" }] as any)
  vi.mocked(mailbox.apiGetMailbox).mockResolvedValue({ status: "connected", mode: "gmail", from_email: "team@example.com" } as any)
  vi.mocked(postCall.apiGetPostCallSettings).mockResolvedValue({ enabled: true, customer_whatsapp: true, customer_email: true, staff_email: false } as any)
  vi.mocked(endpoints.apiGetUsers).mockResolvedValue([{ status: "active" }] as any)
  vi.mocked(wallet.apiGetWallet).mockResolvedValue({ balance_paise: 989820, active: true, low: false } as any)
  vi.mocked(packs.apiGetMyPacks).mockResolvedValue({ on_packs: false, held: {}, meters: [], why_not: null })
  vi.mocked(endpoints.apiGetCalls).mockRejectedValue(new Error("Server unavailable"))
}

const row = (id: string) => screen.getByTestId(`step-${id}`)

describe("SetupChecklist", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
    mockAll()
  })

  it("shows each step's real status", async () => {
    renderWithQuery(<SetupChecklist />)
    await waitFor(() => expect(row("whatsapp")).toHaveAttribute("data-state", "done"))
    expect(within(row("whatsapp")).getByText(/\+91 70334 46606 · checked with Meta/)).toBeInTheDocument()
    expect(row("templates")).toHaveAttribute("data-state", "waiting")
    expect(within(row("email")).getByText("team@example.com · Gmail")).toBeInTheDocument()
    expect(within(row("billing")).getByText("Pay-as-you-go · wallet ₹9,898.20")).toBeInTheDocument()
    expect(row("knowledge")).toHaveAttribute("data-state", "todo")
    expect(within(row("knowledge")).getByRole("link", { name: "Add knowledge" })).toHaveAttribute("href", "/channels/widget")
  })

  it("keeps the other steps when one check fails", async () => {
    renderWithQuery(<SetupChecklist />)
    await waitFor(() => expect(row("test-call")).toHaveAttribute("data-state", "error"), { timeout: 4000 })
    expect(within(row("test-call")).getByText("Server unavailable")).toBeInTheDocument()
    expect(row("agent")).toHaveAttribute("data-state", "done")
  })

  it("counts only required steps in the progress", async () => {
    renderWithQuery(<SetupChecklist />)
    // business, agent, phone, whatsapp, email, billing done; templates waiting; test call errored.
    expect(await screen.findByText("6 of 8 required steps done")).toBeInTheDocument()
  })

  it("does not ask for data a role can't see", async () => {
    signIn("AGENT", ["calls.read"])
    renderWithQuery(<SetupChecklist />)
    await waitFor(() => expect(row("billing")).toHaveAttribute("data-state", "locked"))
    expect(wallet.apiGetWallet).not.toHaveBeenCalled()
    expect(within(row("billing")).queryByRole("link")).not.toBeInTheDocument()
  })
})

describe("setup status rules", () => {
  it("marks WhatsApp broken only when Meta says so", () => {
    expect(whatsappStatus([wa]).state).toBe("waiting")
    expect(whatsappStatus([wa], { checked_at: "", cached: false, results: [{ id: "whatsapp:w1", state: "failed", message: "Token expired.", checked_at: "" }] })).toEqual({
      state: "failed",
      detail: "+91 70334 46606: Token expired.",
    })
  })

  it("treats drafts as not sent and rejections as a problem", () => {
    expect(templatesStatus([{ status: "DRAFT" }] as any).state).toBe("todo")
    expect(templatesStatus([{ status: "REJECTED" }] as any).state).toBe("failed")
    expect(templatesStatus([{ status: "APPROVED" }, { status: "PENDING" }] as any)).toEqual({ state: "done", detail: "1 approved, 1 waiting for Meta" })
  })

  it("calls billing paused only for an empty pay-as-you-go wallet", () => {
    expect(billingStatus({ balance_paise: 0, active: true, low: true } as any).state).toBe("failed")
    const legacy = { on_packs: false, held: {}, meters: [], why_not: "Your workspace has unlimited legacy access. Contact support to move to packs." }
    expect(billingStatus({ balance_paise: 0, active: false, low: true } as any, legacy)).toEqual({ state: "done", detail: "Unlimited access (legacy plan). Nothing to pay." })
    const none = { on_packs: true, held: {}, meters: [], why_not: null }
    expect(billingStatus({ balance_paise: 0, active: false, low: true } as any, none).state).toBe("todo")
  })
})
