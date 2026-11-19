import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as api from "@/lib/api/widget-leads"
import type { WidgetLeadDetail } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { LeadDetail } from "./lead-detail"
import { CALL_STATUS_LABEL, needsFollowUp, utmLabel } from "./lead-status"

vi.mock("@/lib/api/widget-leads")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))

const lead = (over: Partial<WidgetLeadDetail> = {}): WidgetLeadDetail => ({
  id: "l1",
  name: "Priya",
  phone: "+919000000123",
  email: "priya@example.com",
  interest: "Bridal makeup on 12 Dec",
  answers: [],
  page_url: "https://shop.test/pricing",
  consent_call: true,
  call_status: "no_answer",
  call_attempts: 1,
  call_id: "c1",
  crm_lead_id: "crm1",
  conversation_id: "conv1",
  created_at: "2026-10-20T09:00:00Z",
  referrer: "https://www.google.com/",
  utm: { utm_source: "google", utm_campaign: "diwali" },
  user_agent: "Chrome on macOS",
  ip_address: "203.0.113.5",
  consent_text: "I agree that Apna Salon may call me.",
  consent_at: "2026-10-20T09:01:00Z",
  consent_ip: "203.0.113.5",
  call_note: "After 5pm please",
  call_requested_at: "2026-10-20T09:01:00Z",
  last_call_error: null,
  customer_id: "cust1",
  ...over,
})

describe("lead status helpers", () => {
  it("says which leads need a person", () => {
    for (const s of ["requested", "no_answer", "failed", "blocked"] as const) expect(needsFollowUp(s)).toBe(true)
    for (const s of ["none", "calling", "completed"] as const) expect(needsFollowUp(s)).toBe(false)
  })

  it("has plain-English labels and tidy campaign names", () => {
    expect(CALL_STATUS_LABEL.completed).toBe("Spoke with them")
    expect(utmLabel("utm_source")).toBe("Source")
    expect(utmLabel("utm_campaign")).toBe("Campaign")
  })
})

describe("LeadDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
  })

  it("shows contact, attribution, call history and the exact consent the visitor saw", async () => {
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead())
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)

    expect(await screen.findByText("+919000000123")).toBeInTheDocument()
    expect(screen.getByText("Bridal makeup on 12 Dec")).toBeInTheDocument()
    expect(screen.getByText("No answer")).toBeInTheDocument()
    expect(screen.getByText("After 5pm please")).toBeInTheDocument()
    expect(screen.getByText(/I agree that Apna Salon may call me\./)).toBeInTheDocument()
    expect(screen.getByText("Source: google")).toBeInTheDocument()
    expect(screen.getByText("Campaign: diwali")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Open in CRM/ })).toHaveAttribute("href", "/crm/leads/crm1")
    expect(screen.getByRole("link", { name: /View the call/ })).toHaveAttribute("href", "/calls/c1")
  })

  it("shows the visitor's answers under the business's own question labels", async () => {
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(
      lead({
        answers: [
          { key: "service", label: "Which service?", type: "select", value: "Bridal" },
          { key: "guests", label: "Number of guests", type: "number", value: 120 },
          { key: "offers", label: "Send me offers", type: "checkbox", value: true },
          { key: "kids", label: "Bringing children", type: "checkbox", value: false },
        ],
      }),
    )
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    expect(await screen.findByText("Their answers")).toBeInTheDocument()
    expect(screen.getByText("Which service?")).toBeInTheDocument()
    expect(screen.getByText("Bridal")).toBeInTheDocument()
    expect(screen.getByText("120")).toBeInTheDocument()
    expect(screen.getByText("Send me offers").nextSibling).toHaveTextContent("Yes")
    expect(screen.getByText("Bringing children").nextSibling).toHaveTextContent("No")
  })

  it("has no answers section when the chat has no custom questions", async () => {
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead())
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    await screen.findByText("+919000000123")
    expect(screen.queryByText("Their answers")).not.toBeInTheDocument()
  })

  it("lets staff call again, and says what happened", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead())
    vi.mocked(api.apiCallWidgetLead).mockResolvedValue(lead({ call_status: "calling", call_attempts: 2 }))
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    await user.click(await screen.findByRole("button", { name: "Call again with the AI agent" }))
    await waitFor(() => expect(api.apiCallWidgetLead).toHaveBeenCalledWith("l1"))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("The AI agent is calling now"))
  })

  it("reports a refused call", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead())
    vi.mocked(api.apiCallWidgetLead).mockRejectedValue(new Error("no"))
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    await user.click(await screen.findByRole("button", { name: "Call again with the AI agent" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
  })

  it("won't offer a call to someone who did not agree to one", async () => {
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead({ consent_call: false, consent_text: null, consent_at: null, call_status: "none", call_attempts: 0 }))
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    const button = await screen.findByRole("button", { name: "Call with the AI agent" })
    expect(button).toBeDisabled()
    expect(screen.getByText(/haven't agreed to a call/)).toBeInTheDocument()
    expect(screen.queryByText(/I agree that/)).not.toBeInTheDocument()
  })

  it("hides the call button from people who can only view", async () => {
    signIn("AGENT", ["customers.read"])
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead())
    renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    await screen.findByText("+919000000123")
    expect(screen.queryByRole("button", { name: /Call/ })).not.toBeInTheDocument()
  })

  it("shows the last problem and handles a lead that failed to load", async () => {
    vi.mocked(api.apiGetWidgetLead).mockResolvedValue(lead({ call_status: "failed", last_call_error: "Exotel could not reach it" }))
    const { unmount } = renderWithQuery(<LeadDetail id="l1" onClose={() => {}} />)
    expect(await screen.findByText("Exotel could not reach it")).toBeInTheDocument()
    unmount()

    vi.mocked(api.apiGetWidgetLead).mockRejectedValue(new Error("boom"))
    renderWithQuery(<LeadDetail id="l2" onClose={() => {}} />)
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })
})
