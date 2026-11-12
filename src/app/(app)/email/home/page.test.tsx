import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-studio"
import { renderWithQuery, signIn } from "@/test/utils"
import EmailHomePage from "./page"
import EmailAnalyticsPage from "../analytics/page"

vi.mock("@/lib/api/email-studio", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-studio")>()
  return { ...real, apiGetEmailOverview: vi.fn(), apiGetSendTimes: vi.fn(), apiGetAutopilot: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const overview: api.EmailOverview = {
  campaigns_by_status: { completed: 2 },
  contacts_by_status: { sent: 60, failed: 2 },
  customers_with_email: 120,
  customers_total: 150,
  opens: 24,
  clicks: 6,
  delivered_basis: 60,
  daily_sends: [{ day: "2026-11-11", count: 30 }],
  campaigns: [
    { id: "c1", name: "Diwali offer", status: "completed", scheduled_at: null, created_at: "2026-11-01T00:00:00Z", sent: 40, failed: 1, pending: 0, opened: 20, clicked: 5 },
    { id: "c2", name: "Quiet one", status: "completed", scheduled_at: null, created_at: "2026-11-02T00:00:00Z", sent: 20, failed: 1, pending: 0, opened: 4, clicked: 1 },
    { id: "c3", name: "Next week", status: "scheduled", scheduled_at: "2026-11-20T10:00:00Z", created_at: "2026-11-03T00:00:00Z", sent: 0, failed: 0, pending: 50, opened: 0, clicked: 0 },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["campaigns.read", "campaigns.manage"])
  vi.mocked(api.apiGetEmailOverview).mockResolvedValue(overview)
  vi.mocked(api.apiGetSendTimes).mockResolvedValue({
    timezone: "Asia/Kolkata", events: 0, learned: 0,
    heatmap: Array.from({ length: 7 }, () => Array(24).fill(0)),
    slots: [{ at: "2026-11-17T04:30:00+00:00", local: "Tuesday 10:00", score: 100, reason: "Tuesdays around 10:00 is when business email is read most.", source: "default" }],
  })
  vi.mocked(api.apiGetAutopilot).mockResolvedValue({ enabled: false, goal: "", mode: "review", day: 0, last_week: null, last_campaign_id: null, last_run_note: null, ready: null })
})

describe("EmailHomePage", () => {
  it("leads with sends, open rate and click rate, then the best time and the autopilot", async () => {
    renderWithQuery(<EmailHomePage />)
    expect(await screen.findByText("40%")).toBeInTheDocument() // 24 of 60 opened
    expect(screen.getByText("10%")).toBeInTheDocument() // 6 of 60 clicked
    expect(screen.getByText("24 people opened")).toBeInTheDocument()
    expect(await screen.findByText(/Next best:/)).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "No opens yet, so no pattern to show" })).toBeInTheDocument()
    expect(await screen.findByRole("link", { name: "Set up autopilot" })).toBeInTheDocument()
  })

  it("shows each recent campaign with its own open and click rate, and what is scheduled", async () => {
    renderWithQuery(<EmailHomePage />)
    const link = await screen.findByRole("link", { name: /Diwali offer/ })
    expect(link).toHaveTextContent("50% opened")
    expect(link).toHaveTextContent("13% clicked")
    expect(screen.getByRole("link", { name: /Quiet one/ })).toHaveTextContent("20% opened")
    expect(screen.getByRole("link", { name: /Next week/ })).toHaveTextContent("50 people")
  })

  it("does not invent rates when nothing has been sent", async () => {
    vi.mocked(api.apiGetEmailOverview).mockResolvedValue({ ...overview, opens: 0, clicks: 0, delivered_basis: 0, contacts_by_status: {}, campaigns: [] })
    renderWithQuery(<EmailHomePage />)
    expect(await screen.findByText("No emails sent yet")).toBeInTheDocument()
    expect(screen.getAllByText("–").length).toBeGreaterThanOrEqual(2)
  })
})

describe("EmailAnalyticsPage", () => {
  it("reports opened and clicked per campaign and warns that opens are an estimate", async () => {
    renderWithQuery(<EmailAnalyticsPage />)
    const row = (await screen.findByRole("link", { name: "Diwali offer" })).closest("tr") as HTMLElement
    expect(row).toHaveTextContent("50%")
    expect(row).toHaveTextContent("13%")
    expect(screen.getByText(/Opens are an estimate/)).toBeInTheDocument()
    expect(screen.getByText("Open rate")).toBeInTheDocument()
  })
})
