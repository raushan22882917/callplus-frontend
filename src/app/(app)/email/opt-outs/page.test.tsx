import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-compliance"
import { renderWithQuery, signIn } from "@/test/utils"
import EmailOptOutsPage from "./page"

vi.mock("@/lib/api/email-compliance", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-compliance")>()
  return { ...real, apiListSuppressions: vi.fn(), apiAddSuppression: vi.fn(), apiRemoveSuppression: vi.fn(), apiRecordEmailConsent: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const rows = [
  { id: "1", email: "gone@example.com", reason: "unsubscribed" as const, source: "one_click", detail: null, created_at: "2026-11-01T00:00:00Z" },
  { id: "2", email: "bad@example.com", reason: "bounced" as const, source: "provider_resend", detail: null, created_at: "2026-11-02T00:00:00Z" },
  { id: "3", email: "angry@example.com", reason: "complaint" as const, source: "provider_resend", detail: null, created_at: "2026-11-03T00:00:00Z" },
  { id: "4", email: "boss@example.com", reason: "manual" as const, source: "staff", detail: null, created_at: "2026-11-04T00:00:00Z" },
]

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["campaigns.read", "campaigns.manage"])
  vi.mocked(api.apiListSuppressions).mockResolvedValue(rows)
})

describe("EmailOptOutsPage", () => {
  it("lists who must not be emailed and why", async () => {
    renderWithQuery(<EmailOptOutsPage />)
    expect(await screen.findByText("gone@example.com")).toBeInTheDocument()
    expect(screen.getAllByText("Reported spam").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Unsubscribed").length).toBeGreaterThan(0)
  })

  it("lets staff remove a staff-added or bounced address, but never an unsubscribe or a spam report", async () => {
    renderWithQuery(<EmailOptOutsPage />)
    await screen.findByText("gone@example.com")
    expect(screen.getByRole("button", { name: "Remove boss@example.com" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Remove bad@example.com" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove gone@example.com" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove angry@example.com" })).not.toBeInTheDocument()
    expect(screen.getAllByText(/Their choice/)).toHaveLength(2)
  })

  it("removes an address when asked", async () => {
    vi.mocked(api.apiRemoveSuppression).mockResolvedValue()
    const user = userEvent.setup()
    renderWithQuery(<EmailOptOutsPage />)
    await user.click(await screen.findByRole("button", { name: "Remove boss@example.com" }))
    await waitFor(() => expect(api.apiRemoveSuppression).toHaveBeenCalledWith("4"))
  })

  it("filters by reason and counts each kind", async () => {
    const user = userEvent.setup()
    renderWithQuery(<EmailOptOutsPage />)
    await screen.findByText("gone@example.com")
    await user.click(screen.getByRole("button", { name: "Bounced" }))
    expect(screen.getByText("bad@example.com")).toBeInTheDocument()
    expect(screen.queryByText("gone@example.com")).not.toBeInTheDocument()
    expect(api.apiListSuppressions).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Do not email", { selector: "dt" }).nextElementSibling).toHaveTextContent("4")
  })

  it("blocks an address and records consent", async () => {
    vi.mocked(api.apiAddSuppression).mockResolvedValue(rows[3])
    vi.mocked(api.apiRecordEmailConsent).mockResolvedValue({ recorded: 1 })
    const user = userEvent.setup()
    renderWithQuery(<EmailOptOutsPage />)
    await screen.findByText("gone@example.com")
    await user.type(screen.getByLabelText("Email address", { selector: "#block-email" }), "x@example.com")
    await user.click(screen.getByRole("button", { name: "Block" }))
    await waitFor(() => expect(api.apiAddSuppression).toHaveBeenCalledWith("x@example.com"))
    await user.type(screen.getByLabelText("Email address", { selector: "#consent-email" }), "ok@example.com")
    await user.click(screen.getByRole("button", { name: "Record consent" }))
    await waitFor(() => expect(api.apiRecordEmailConsent).toHaveBeenCalledWith("ok@example.com", ""))
  })

  it("hides the editing forms from someone who can only read", async () => {
    signIn("AGENT", ["campaigns.read"])
    renderWithQuery(<EmailOptOutsPage />)
    await screen.findByText("gone@example.com")
    expect(screen.queryByRole("button", { name: "Block" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument()
  })
})
