import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as platform from "@/lib/api/platform"
import type { AdminVobizSetup, AdminNumberRequest } from "@/lib/api/platform"
import { renderWithQuery } from "@/test/utils"
import { PhoneNumbersPanel } from "./phone-numbers-panel"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/api/platform", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/platform")>()),
  apiAdminVobiz: vi.fn(),
  apiAdminListNumberRequests: vi.fn(),
  apiAdminAssignNumberRequest: vi.fn(),
  apiAdminDeclineNumberRequest: vi.fn(),
  apiAdminAssignNumber: vi.fn(),
  apiAdminUnassignNumber: vi.fn(),
  apiAdminListTenants: vi.fn(),
}))

const AGENT = "3f2b8c1e-1d2a-4b5c-9e8f-0a1b2c3d4e5f"
const setup = (over: Partial<AdminVobizSetup> = {}): AdminVobizSetup => ({
  configured: true,
  missing: [],
  stream_url: "wss://rt.example/ws/vobiz?k=abc",
  setup_steps: ["Add a Voicebot applet"],
  numbers: [
    { e164: "+918071111111", assigned: false, tenant_id: null, tenant_name: null, phone_number_id: null },
    { e164: "+918072222222", assigned: true, tenant_id: "t2", tenant_name: "Acme Clinic", phone_number_id: "pn2" },
  ],
  error: null,
  ...over,
})
const request: AdminNumberRequest = {
  id: "req1", tenant_id: "t1", tenant_name: "Demo Salon", tenant_slug: "demo-salon", plan_tier: "starter",
  requested_by_email: "owner@example.com", note: "Bengaluru please", status: "pending", admin_note: null,
  phone_number: null, created_at: "2026-11-20T10:00:00Z", resolved_at: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(platform.apiAdminVobiz).mockResolvedValue(setup())
  vi.mocked(platform.apiAdminListNumberRequests).mockResolvedValue([request])
})

describe("Admin phone numbers", () => {
  it("lists what is missing when the platform Vobiz account is not set up, and shows Vobiz errors", async () => {
    vi.mocked(platform.apiAdminVobiz).mockResolvedValue(setup({ configured: false, missing: ["VOBIZ_PLATFORM_AUTH_ID", "VOBIZ_PLATFORM_AUTH_TOKEN"], stream_url: null, numbers: [], error: "timed out" }))
    renderWithQuery(<PhoneNumbersPanel />)
    expect(await screen.findByText("VOBIZ_PLATFORM_AUTH_ID")).toBeInTheDocument()
    expect(screen.getByText("VOBIZ_PLATFORM_AUTH_TOKEN")).toBeInTheDocument()
    expect(screen.getByText(/Could not reach Vobiz: timed out/)).toBeInTheDocument()
  })

  it("shows the stream address with a copy button when set up", async () => {
    renderWithQuery(<PhoneNumbersPanel />)
    expect(await screen.findByDisplayValue("wss://rt.example/ws/vobiz?k=abc")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Copy stream address" })).toBeInTheDocument()
    expect(screen.getByText("Add a Voicebot applet")).toBeInTheDocument()
  })

  it("shows pending requests by default and can show all", async () => {
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPanel />)
    expect(await screen.findByText("Bengaluru please")).toBeInTheDocument()
    expect(screen.getByText("owner@example.com")).toBeInTheDocument()
    expect(platform.apiAdminListNumberRequests).toHaveBeenCalledWith("pending")
    await user.click(within(screen.getByRole("group", { name: "Show requests" })).getByRole("button", { name: "All" }))
    await waitFor(() => expect(platform.apiAdminListNumberRequests).toHaveBeenCalledWith("all"))
  })

  it("assigns a free number to a request, with an optional agent", async () => {
    vi.mocked(platform.apiAdminAssignNumberRequest).mockResolvedValue({ ...request, status: "assigned", phone_number: "+918071111111" })
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPanel />)
    await user.click(await screen.findByRole("button", { name: "Assign a number to Demo Salon" }))
    const dialog = await screen.findByRole("dialog")
    const picker = within(dialog).getByLabelText("Number")
    // Only free numbers are offered.
    expect(within(picker).queryByRole("option", { name: "+918072222222" })).not.toBeInTheDocument()
    await user.selectOptions(picker, "+918071111111")
    await user.type(within(dialog).getByLabelText("AI agent ID (optional)"), "not-an-id")
    expect(within(dialog).getByRole("button", { name: "Assign number" })).toBeDisabled()
    await user.clear(within(dialog).getByLabelText("AI agent ID (optional)"))
    await user.type(within(dialog).getByLabelText("AI agent ID (optional)"), AGENT)
    await user.click(within(dialog).getByRole("button", { name: "Assign number" }))
    await waitFor(() =>
      expect(platform.apiAdminAssignNumberRequest).toHaveBeenCalledWith("req1", { e164: "+918071111111", ai_agent_id: AGENT }),
    )
  })

  it("declines a request with a note", async () => {
    vi.mocked(platform.apiAdminDeclineNumberRequest).mockResolvedValue({ ...request, status: "declined" })
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPanel />)
    await user.click(await screen.findByRole("button", { name: "Decline request from Demo Salon" }))
    const dialog = await screen.findByRole("dialog")
    await user.type(within(dialog).getByLabelText("Note for the business (optional)"), "None free in Bengaluru")
    await user.click(within(dialog).getByRole("button", { name: "Decline" }))
    await waitFor(() => expect(platform.apiAdminDeclineNumberRequest).toHaveBeenCalledWith("req1", "None free in Bengaluru"))
  })

  it("assigns a free number straight to a business", async () => {
    vi.mocked(platform.apiAdminListTenants).mockResolvedValue([
      { id: "t1", name: "Demo Salon", slug: "demo-salon", status: "active", created_at: "", users: 1, phone_numbers: 0, calls_month: 0, usage_cost_month: 0, currency: "INR" },
    ])
    vi.mocked(platform.apiAdminAssignNumber).mockResolvedValue({})
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPanel />)
    await user.click(await screen.findByRole("button", { name: "Assign +918071111111 to a business" }))
    const dialog = await screen.findByRole("dialog")
    await user.selectOptions(await within(dialog).findByLabelText("Business"), "t1")
    await user.click(within(dialog).getByRole("button", { name: "Assign number" }))
    await waitFor(() => expect(platform.apiAdminAssignNumber).toHaveBeenCalledWith("t1", { e164: "+918071111111", ai_agent_id: null }))
  })

  it("unassigns a number after confirming", async () => {
    vi.mocked(platform.apiAdminUnassignNumber).mockResolvedValue()
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPanel />)
    expect(await screen.findByText("Acme Clinic")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Unassign +918072222222" }))
    const dialog = await screen.findByRole("dialog")
    expect(platform.apiAdminUnassignNumber).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole("button", { name: "Unassign" }))
    await waitFor(() => expect(platform.apiAdminUnassignNumber).toHaveBeenCalledWith("pn2"))
  })
})
