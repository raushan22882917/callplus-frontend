import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-studio"
import { renderWithQuery } from "@/test/utils"
import { AutopilotCard, AutopilotSummary } from "./autopilot-card"

vi.mock("@/lib/api/email-studio", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-studio")>()
  return { ...real, apiGetAutopilot: vi.fn(), apiSaveAutopilot: vi.fn(), apiRunAutopilot: vi.fn() }
})
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

const off: api.Autopilot = { enabled: false, goal: "", mode: "review", day: 0, last_week: null, last_campaign_id: null, last_run_note: null, ready: null }

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.apiGetAutopilot).mockResolvedValue(off)
})

describe("AutopilotCard", () => {
  it("saves the goal, who approves, and the day, and nothing is sent until there is a change", async () => {
    vi.mocked(api.apiSaveAutopilot).mockResolvedValue({ ...off, enabled: true, goal: "A weekly tip", mode: "send", day: 2 })
    const user = userEvent.setup()
    renderWithQuery(<AutopilotCard canManage />)
    const save = await screen.findByRole("button", { name: "Save" })
    expect(save).toBeDisabled()
    await user.click(screen.getByRole("switch", { name: "Weekly autopilot" }))
    await user.type(screen.getByLabelText("What should it email about?"), "A weekly tip")
    await user.click(screen.getByRole("radio", { name: /Send it for me/ }))
    await user.selectOptions(screen.getByLabelText("Draft it on"), "Wednesday")
    await user.click(save)
    await waitFor(() => expect(api.apiSaveAutopilot).toHaveBeenCalledWith({ enabled: true, goal: "A weekly tip", mode: "send", day: 2 }))
    expect(toast.success).toHaveBeenCalledWith("Autopilot is on")
  })

  it("fills the goal from an idea", async () => {
    const user = userEvent.setup()
    renderWithQuery(<AutopilotCard canManage />)
    await user.click(await screen.findByRole("button", { name: "A short weekly tip, and a reminder to book" }))
    expect(screen.getByLabelText("What should it email about?")).toHaveValue("A short weekly tip, and a reminder to book")
  })

  it("drafts now only from saved settings, and says what happened", async () => {
    vi.mocked(api.apiGetAutopilot).mockResolvedValue({ ...off, enabled: true, goal: "A weekly tip" })
    vi.mocked(api.apiRunAutopilot).mockResolvedValue({ status: "drafted", reason: "Draft ready for your approval (92/100 check).", campaign_id: "c9", score: 92 })
    const user = userEvent.setup()
    renderWithQuery(<AutopilotCard canManage />)
    const now = await screen.findByRole("button", { name: /Draft this week's email now/ })
    expect(now).toBeEnabled()
    await user.type(screen.getByLabelText("What should it email about?"), " and a reminder")
    expect(now).toBeDisabled() // unsaved changes: save first so the draft matches what is on screen
    await user.clear(screen.getByLabelText("What should it email about?"))
    await user.type(screen.getByLabelText("What should it email about?"), "A weekly tip")
    await user.click(now)
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("This week's email is drafted", { description: "Draft ready for your approval (92/100 check)." }))
  })

  it("explains what is missing and what it did last, with a link to the draft", async () => {
    vi.mocked(api.apiGetAutopilot).mockResolvedValue({ ...off, enabled: true, goal: "Tip", ready: "Add your business name and postal address in Settings > Privacy first.", last_run_note: "Draft ready for your approval (88/100 check).", last_campaign_id: "c7" })
    renderWithQuery(<AutopilotCard canManage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("postal address")
    expect(screen.getByRole("link", { name: "Open it" })).toHaveAttribute("href", "/campaigns/c7")
  })

  it("is read-only for someone who cannot manage campaigns", async () => {
    renderWithQuery(<AutopilotCard canManage={false} />)
    expect(await screen.findByLabelText("What should it email about?")).toBeDisabled()
    expect(screen.getByRole("switch", { name: "Weekly autopilot" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument()
  })

  it("reports a refused save", async () => {
    vi.mocked(api.apiSaveAutopilot).mockRejectedValue(new AxiosError("bad", "ERR_BAD_REQUEST", undefined, undefined, { status: 422, data: { detail: "Tell the autopilot what to send about." } } as never))
    const user = userEvent.setup()
    renderWithQuery(<AutopilotCard canManage />)
    await user.click(await screen.findByRole("switch", { name: "Weekly autopilot" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Could not save", { description: "Tell the autopilot what to send about." }))
  })
})

describe("AutopilotSummary", () => {
  it("invites setup when it is off and shows the schedule when it is on", async () => {
    const { unmount } = renderWithQuery(<AutopilotSummary />)
    expect(await screen.findByText("Off")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Set up autopilot" })).toHaveAttribute("href", "/email/autopilot")
    unmount()
    vi.mocked(api.apiGetAutopilot).mockResolvedValue({ ...off, enabled: true, goal: "A weekly tip", day: 4 })
    renderWithQuery(<AutopilotSummary />)
    expect(await screen.findByText("On")).toBeInTheDocument()
    expect(screen.getByText(/Every Friday/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Manage autopilot" })).toBeInTheDocument()
  })
})
