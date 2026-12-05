import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as csatApi from "@/lib/api/csat"
import type { CsatSettings, CsatSummary, CsatSurvey } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { toast } from "sonner"
import { CsatTab } from "./csat-tab"

vi.mock("@/lib/api/csat")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const settings: CsatSettings = {
  enabled: false,
  after_calls: true,
  after_tickets: true,
  channel: "auto",
  delay_minutes: 5,
  cooldown_hours: 24,
  expire_hours: 48,
  min_call_seconds: 15,
  low_score_ticket_threshold: 2,
  question: "How satisfied were you? Reply 1 to 5.",
  thank_you: "Thank you for your feedback!",
}

const summary: CsatSummary = {
  days: 30,
  surveys_sent: 5,
  responses: 4,
  response_rate: 0.8,
  average_rating: 3.75,
  csat_percent: 75,
  distribution: { "1": 0, "2": 1, "3": 0, "4": 2, "5": 1 },
  by_source: { call: { average_rating: 4.3, responses: 3 }, ticket: { average_rating: 2, responses: 1 } },
  by_status: { answered: 4, sent: 1 },
}

const emptySummary: CsatSummary = {
  days: 30,
  surveys_sent: 0,
  responses: 0,
  response_rate: null,
  average_rating: null,
  csat_percent: null,
  distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
  by_source: {},
  by_status: {},
}

const survey = (over: Partial<CsatSurvey>): CsatSurvey => ({
  id: "s1",
  customer_id: "c1",
  source_type: "call",
  source_id: "src1",
  channel: "sms",
  status: "answered",
  rating: 5,
  comment: "Great service",
  error: null,
  send_at: "2026-10-15T10:00:00Z",
  sent_at: "2026-10-15T10:05:00Z",
  answered_at: "2026-10-15T10:20:00Z",
  ...over,
})

function mockApi(over: { settings?: CsatSettings; summary?: CsatSummary; surveys?: CsatSurvey[] } = {}) {
  vi.mocked(csatApi.apiGetCsatSettings).mockResolvedValue(over.settings ?? settings)
  vi.mocked(csatApi.apiGetCsatSummary).mockResolvedValue(over.summary ?? summary)
  vi.mocked(csatApi.apiListCsatSurveys).mockResolvedValue(over.surveys ?? [])
  vi.mocked(csatApi.apiUpdateCsatSettings).mockImplementation(async (data) => ({ ...settings, ...data }))
}

describe("CsatTab", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
  })

  it("shows the satisfaction numbers from the summary", async () => {
    mockApi()
    renderWithQuery(<CsatTab />)

    expect(await screen.findByText("75%")).toBeInTheDocument()
    expect(screen.getByText("3.75")).toBeInTheDocument()
    expect(screen.getByText("80%")).toBeInTheDocument()
    expect(screen.getByText("5 surveys delivered")).toBeInTheDocument()
    expect(csatApi.apiGetCsatSummary).toHaveBeenCalledWith(30)
  })

  it("splits the average by calls and tickets", async () => {
    mockApi()
    renderWithQuery(<CsatTab />)

    const calls = (await screen.findByText("calls")).closest("li")!
    expect(within(calls).getByText("4.3")).toBeInTheDocument()
    const tickets = screen.getByText("tickets").closest("li")!
    expect(within(tickets).getByText("2")).toBeInTheDocument()
  })

  it("shows dashes and a hint instead of fake numbers when there are no responses", async () => {
    mockApi({ summary: emptySummary })
    renderWithQuery(<CsatTab />)

    expect(await screen.findByText("No responses in this period yet.")).toBeInTheDocument()
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3)
    expect(screen.queryByText("NaN%")).not.toBeInTheDocument()
  })

  it("lists recent surveys with status, rating and comment", async () => {
    mockApi({
      surveys: [
        survey({}),
        survey({ id: "s2", source_type: "ticket", status: "failed", rating: null, comment: null, error: "The SMS channel is not enabled", channel: null, answered_at: null }),
      ],
    })
    renderWithQuery(<CsatTab />)

    expect(await screen.findByText("Great service")).toBeInTheDocument()
    expect(screen.getByText("answered")).toBeInTheDocument()
    expect(screen.getByText("failed")).toHaveAttribute("title", "The SMS channel is not enabled")
  })

  it("explains how to get the first survey when none exist", async () => {
    mockApi({ surveys: [] })
    renderWithQuery(<CsatTab />)
    expect(await screen.findByText(/No surveys yet/)).toBeInTheDocument()
  })

  it("turns surveys on and saves the full settings", async () => {
    mockApi()
    const user = userEvent.setup()
    renderWithQuery(<CsatTab />)

    const toggle = await screen.findByRole("switch", { name: "Enable surveys" })
    expect(toggle).not.toBeChecked()
    await user.click(toggle)
    expect(toggle).toBeChecked()
    await user.click(screen.getByRole("button", { name: "Save settings" }))

    await waitFor(() => expect(csatApi.apiUpdateCsatSettings).toHaveBeenCalledTimes(1))
    expect(vi.mocked(csatApi.apiUpdateCsatSettings).mock.calls[0][0]).toEqual({ ...settings, enabled: true, channel: "whatsapp" }) // SMS is not offered
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Survey settings saved"))
  })

  it("reports a save failure", async () => {
    mockApi()
    vi.mocked(csatApi.apiUpdateCsatSettings).mockRejectedValue(new Error("Not allowed"))
    const user = userEvent.setup()
    renderWithQuery(<CsatTab />)

    await user.click(await screen.findByRole("button", { name: "Save settings" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(vi.mocked(toast.error).mock.calls[0][0]).toBe("Couldn't save")
  })

  it("won't save a question that is too short or an empty thank-you", async () => {
    mockApi()
    const user = userEvent.setup()
    renderWithQuery(<CsatTab />)

    const question = await screen.findByLabelText("Question")
    await user.clear(question)
    await user.type(question, "Hi")
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled()

    await user.clear(question)
    await user.type(question, "How did we do? Reply 1-5")
    expect(screen.getByRole("button", { name: "Save settings" })).toBeEnabled()

    await user.clear(screen.getByLabelText("Thank-you message"))
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled()
  })

  it("keeps numeric fields inside their limits", async () => {
    mockApi()
    const user = userEvent.setup()
    renderWithQuery(<CsatTab />)

    const expire = await screen.findByLabelText("Stop waiting for a reply after (hours)")
    await user.clear(expire)
    expect(expire).toHaveValue(1) // never below 1 hour
    const low = screen.getByLabelText("Open a ticket at or below (0 = never)")
    await user.clear(low)
    await user.type(low, "9")
    expect(low).toHaveValue(4) // 1-4 stars only; 5 would flag happy customers
  })

  it("is read-only for people without settings permission", async () => {
    signIn("AGENT", ["analytics.read"])
    mockApi()
    renderWithQuery(<CsatTab />)

    expect(await screen.findByRole("switch", { name: "Enable surveys" })).toBeDisabled()
    expect(screen.getByLabelText("Question")).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Save settings" })).not.toBeInTheDocument()
  })

  it("shows an error state instead of crashing when the summary fails", async () => {
    mockApi()
    vi.mocked(csatApi.apiGetCsatSummary).mockRejectedValue(new Error("boom"))
    renderWithQuery(<CsatTab />)
    expect(await screen.findByText(/boom/i)).toBeInTheDocument()
  })
})
