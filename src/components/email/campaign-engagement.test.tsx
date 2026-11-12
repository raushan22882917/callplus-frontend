import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-studio"
import { renderWithQuery } from "@/test/utils"
import { EngagementCard, SmartSchedule } from "./campaign-engagement"

vi.mock("@/lib/api/email-studio", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-studio")>()
  return { ...real, apiGetCampaignReport: vi.fn(), apiGetSendTimes: vi.fn(), apiAutoSchedule: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const slots: api.SendSlot[] = [
  { at: "2026-11-17T10:00:00+00:00", local: "Tuesday 10:00", score: 100, reason: "Best because reasons.", source: "default" },
  { at: "2026-11-18T10:00:00+00:00", local: "Wednesday 10:00", score: 96, reason: "Second.", source: "default" },
]
const report = (over: Partial<api.CampaignReport> = {}): api.CampaignReport => ({
  id: "c1", name: "Promo", status: "completed", sent: 40, failed: 0, pending: 0, opened: 18, clicked: 6, open_rate: 45, click_rate: 15,
  links: [{ url: "https://shop.example.com/sale", clicks: 9, people: 6 }], note: "Opens are an estimate.", ...over,
})

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.apiGetSendTimes).mockResolvedValue({ timezone: "UTC", slots, heatmap: [], events: 0, learned: 0 })
})

describe("EngagementCard", () => {
  it("shows opened and clicked as rates with the people behind them, the top links and the honest caveat", async () => {
    vi.mocked(api.apiGetCampaignReport).mockResolvedValue(report())
    renderWithQuery(<EngagementCard campaignId="c1" active={false} />)
    expect(await screen.findByText("45%")).toBeInTheDocument()
    expect(screen.getByText("18 of 40")).toBeInTheDocument()
    expect(screen.getByText("15%")).toBeInTheDocument()
    expect(screen.getByText("shop.example.com/sale")).toBeInTheDocument()
    expect(screen.getByText("6 people")).toBeInTheDocument()
    expect(screen.getByText("Opens are an estimate.")).toBeInTheDocument()
  })

  it("waits for the send before promising numbers", async () => {
    vi.mocked(api.apiGetCampaignReport).mockResolvedValue(report({ sent: 0, opened: 0, clicked: 0, open_rate: 0, click_rate: 0, links: [] }))
    renderWithQuery(<EngagementCard campaignId="c1" active />)
    expect(await screen.findByText(/appear here once the email has gone out/)).toBeInTheDocument()
  })

  it("says when the report cannot be loaded", async () => {
    vi.mocked(api.apiGetCampaignReport).mockRejectedValue(new Error("x"))
    renderWithQuery(<EngagementCard campaignId="c1" active={false} />)
    expect(await screen.findByText("The report could not be loaded.")).toBeInTheDocument()
  })
})

describe("SmartSchedule", () => {
  it("schedules a draft at the chosen time and starts it in one step", async () => {
    vi.mocked(api.apiAutoSchedule).mockResolvedValue({ scheduled_at: slots[1].at, local: "Wednesday 10:00", status: "scheduled", reason: "" })
    const user = userEvent.setup()
    renderWithQuery(<SmartSchedule campaignId="c1" status="draft" scheduledAt={null} />)
    const list = await screen.findByRole("list", { name: "Suggested send times" })
    await user.click(within(list).getAllByRole("button")[1])
    await user.click(screen.getByRole("button", { name: "Schedule and start" }))
    await waitFor(() => expect(api.apiAutoSchedule).toHaveBeenCalledWith("c1", { at: slots[1].at, launch: true }))
  })

  it("defaults to the best time, and can set the time without starting", async () => {
    vi.mocked(api.apiAutoSchedule).mockResolvedValue({ scheduled_at: slots[0].at, local: "Tuesday 10:00", status: "draft", reason: "" })
    const user = userEvent.setup()
    renderWithQuery(<SmartSchedule campaignId="c1" status="draft" scheduledAt={null} />)
    await screen.findByRole("list", { name: "Suggested send times" })
    await user.click(screen.getByRole("button", { name: "Only set the time" }))
    await waitFor(() => expect(api.apiAutoSchedule).toHaveBeenCalledWith("c1", { at: slots[0].at, launch: false }))
  })

  it("only moves the time of a campaign that is already scheduled", async () => {
    renderWithQuery(<SmartSchedule campaignId="c1" status="scheduled" scheduledAt={slots[0].at} />)
    await screen.findByRole("list", { name: "Suggested send times" })
    expect(screen.getByRole("button", { name: "Move to this time" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Schedule and start" })).not.toBeInTheDocument()
    expect(screen.getByText(/Currently set for/)).toBeInTheDocument()
  })
})
