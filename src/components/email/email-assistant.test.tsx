import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-studio"
import { renderWithQuery } from "@/test/utils"
import { EmailAssistant } from "./email-assistant"

vi.mock("@/lib/api/email-studio", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-studio")>()
  return { ...real, apiCheckEmail: vi.fn(), apiGetSendTimes: vi.fn(), apiSuggestSubjects: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const slots: api.SendSlot[] = [
  { at: "2026-11-17T10:00:00+00:00", local: "Tuesday 10:00", score: 100, reason: "Tuesdays around 10:00 is when business email is read most.", source: "default" },
  { at: "2026-11-18T10:00:00+00:00", local: "Wednesday 10:00", score: 96, reason: "x", source: "default" },
  { at: "2026-11-19T14:00:00+00:00", local: "Thursday 14:00", score: 88, reason: "x", source: "default" },
]

function Harness({ initialSubject = "Hello", initialBody = "Hi {{first_name}}, a message long enough to check." }: { initialSubject?: string; initialBody?: string }) {
  const [subject, setSubject] = useState(initialSubject)
  const [body] = useState(initialBody)
  const [when, setWhen] = useState("")
  return (
    <>
      <EmailAssistant subject={subject} body={body} onSubject={setSubject} scheduledAt={when} onSchedule={(local) => setWhen(local)} />
      <output data-testid="subject">{subject}</output>
      <output data-testid="when">{when}</output>
    </>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.apiGetSendTimes).mockResolvedValue({ timezone: "Asia/Kolkata", slots, heatmap: [], events: 0, learned: 0 })
})

describe("EmailAssistant", () => {
  it("shows the score and every reason as the draft is checked", async () => {
    vi.mocked(api.apiCheckEmail).mockResolvedValue({
      score: 54, label: "risky", stats: { subject_length: 5, words: 9, links: 0 },
      issues: [{ level: "bad", field: "subject", text: "The subject is mostly capitals." }, { level: "tip", field: "body", text: "Greet each person by name." }],
    })
    renderWithQuery(<Harness />)
    expect(await screen.findByRole("img", { name: "Score 54 out of 100, risky" })).toBeInTheDocument()
    expect(screen.getByText("The subject is mostly capitals.")).toBeInTheDocument()
    expect(screen.getByText("Problem:")).toBeInTheDocument() // the level is spoken, not only coloured
    await waitFor(() => expect(api.apiCheckEmail).toHaveBeenCalledWith({ subject: "Hello", body: "Hi {{first_name}}, a message long enough to check." }))
  })

  it("says so when there is nothing to fix", async () => {
    vi.mocked(api.apiCheckEmail).mockResolvedValue({ score: 96, label: "good", issues: [], stats: { subject_length: 5, words: 20, links: 0 } })
    renderWithQuery(<Harness />)
    expect(await screen.findByText(/Nothing to fix/)).toBeInTheDocument()
  })

  it("does not check an empty draft", () => {
    renderWithQuery(<Harness initialSubject="" initialBody="" />)
    expect(screen.getByText(/the check runs by itself/)).toBeInTheDocument()
    expect(api.apiCheckEmail).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: /Suggest with AI/ })).toBeDisabled()
  })

  it("suggests scored subject lines and uses the one that is picked", async () => {
    vi.mocked(api.apiCheckEmail).mockResolvedValue({ score: 90, label: "good", issues: [], stats: { subject_length: 5, words: 20, links: 0 } })
    vi.mocked(api.apiSuggestSubjects).mockResolvedValue([
      { subject: "Your slot is ready, {{first_name}}", angle: "Personal", score: 96, label: "good" },
      { subject: "Ready to book?", angle: "Question", score: 71, label: "fair" },
    ])
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    await user.click(screen.getByRole("button", { name: /Suggest with AI/ }))
    const option = await screen.findByRole("button", { name: "Use subject: Ready to book?" })
    expect(within(option).getByText("71")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Suggest more/ })).toBeInTheDocument()
    await user.click(option)
    expect(screen.getByTestId("subject")).toHaveTextContent("Ready to book?")
  })

  it("offers the best times with the reason, and choosing one fills the send time", async () => {
    vi.mocked(api.apiCheckEmail).mockResolvedValue({ score: 90, label: "good", issues: [], stats: { subject_length: 5, words: 20, links: 0 } })
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    const choices = await screen.findByRole("list", { name: "Suggested send times" })
    const buttons = within(choices).getAllByRole("button")
    expect(buttons).toHaveLength(3)
    expect(within(buttons[0]).getByText("Best")).toBeInTheDocument()
    expect(screen.getByText(/Tuesdays around 10:00/)).toBeInTheDocument()
    await user.click(buttons[1])
    await waitFor(() => expect(screen.getByTestId("when")).toHaveTextContent(api.toLocalInput(slots[1].at)))
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1)
  })

  it("still works when send times cannot be loaded", async () => {
    vi.mocked(api.apiCheckEmail).mockResolvedValue({ score: 90, label: "good", issues: [], stats: { subject_length: 5, words: 20, links: 0 } })
    vi.mocked(api.apiGetSendTimes).mockRejectedValue(new Error("down"))
    renderWithQuery(<Harness />)
    expect(await screen.findByText(/Suggested times could not be loaded/)).toBeInTheDocument()
    expect(await screen.findByText(/Nothing to fix/)).toBeInTheDocument()
  })
})
