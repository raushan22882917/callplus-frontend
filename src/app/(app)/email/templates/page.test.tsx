import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { AxiosError } from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/email-studio"
import { renderWithQuery, signIn } from "@/test/utils"
import EmailTemplatesPage from "./page"

const push = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/email/templates", useSearchParams: () => new URLSearchParams() }))
vi.mock("@/lib/api/email-studio", async (orig) => {
  const real = await orig<typeof import("@/lib/api/email-studio")>()
  return {
    ...real,
    apiListEmailTemplates: vi.fn(), apiCreateEmailTemplate: vi.fn(), apiUpdateEmailTemplate: vi.fn(), apiDeleteEmailTemplate: vi.fn(),
    apiCheckEmail: vi.fn(), apiGetSendTimes: vi.fn(), apiSuggestSubjects: vi.fn(),
  }
})
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("sonner", () => ({ toast }))

const saved: api.EmailTemplate[] = [
  { id: "t1", name: "Diwali offer", subject: "Your Diwali glow, {{first_name}}", body: "Hi {{first_name}}, book your festive facial this week and we will keep a slot for you." },
  { id: "t2", name: "Draft with blanks", subject: "Offer", body: "Our [describe the offer] ends [date]." },
]

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["campaigns.read", "campaigns.manage"])
  vi.mocked(api.apiListEmailTemplates).mockResolvedValue(saved)
  vi.mocked(api.apiCheckEmail).mockResolvedValue({ score: 90, label: "good", issues: [], stats: { subject_length: 5, words: 20, links: 0 } })
  vi.mocked(api.apiGetSendTimes).mockResolvedValue({ timezone: "UTC", slots: [], heatmap: [], events: 0, learned: 0 })
})

describe("EmailTemplatesPage", () => {
  it("shows each saved template as it will read to a customer, and links straight into a campaign", async () => {
    renderWithQuery(<EmailTemplatesPage />)
    const list = await screen.findByRole("list", { name: "My templates" })
    const card = within(list).getByText("Diwali offer").closest("li") as HTMLElement
    expect(card).toHaveTextContent("Your Diwali glow, Priya")
    expect(within(card).getByRole("link", { name: "Use in a campaign" })).toHaveAttribute("href", "/campaigns?channel=email&template=t1")
    const draft = within(list).getByText("Draft with blanks").closest("li") as HTMLElement
    expect(draft).toHaveTextContent("2 blanks to fill in")
    expect(screen.getByRole("tab", { name: "My templates (2)" })).toHaveAttribute("aria-selected", "true")
  })

  it("lands on the starter library when nothing is saved yet", async () => {
    vi.mocked(api.apiListEmailTemplates).mockResolvedValue([])
    renderWithQuery(<EmailTemplatesPage />)
    expect(await screen.findByText("No saved templates yet")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Starter library" })).toHaveAttribute("aria-selected", "true")
    expect(within(screen.getByRole("list", { name: "Starter templates" })).getAllByRole("listitem").length).toBeGreaterThanOrEqual(6)
  })

  it("filters the starters by category", async () => {
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("tab", { name: "Starter library" }))
    await user.click(screen.getByRole("button", { name: "Reminders" }))
    const list = screen.getByRole("list", { name: "Starter templates" })
    expect(within(list).getByText("Appointment reminder")).toBeInTheDocument()
    expect(within(list).queryByText("Ask for a review")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "All" }))
    expect(within(list).getByText("Ask for a review")).toBeInTheDocument()
  })

  it("customises a starter, warns about the blanks, and saves it as a new template", async () => {
    vi.mocked(api.apiCreateEmailTemplate).mockResolvedValue({ id: "t9", name: "New offer", subject: "s", body: "b" })
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("tab", { name: "Starter library" }))
    await user.click(screen.getByRole("button", { name: "Customise New offer" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByLabelText("Name")).toHaveValue("New offer")
    expect(within(dialog).getByRole("status")).toHaveTextContent("[describe the offer], [end date], [link]")
    await user.clear(within(dialog).getByLabelText("Name"))
    await user.type(within(dialog).getByLabelText("Name"), "March offer")
    await user.click(within(dialog).getByRole("button", { name: "Save template" }))
    await waitFor(() => expect(api.apiCreateEmailTemplate).toHaveBeenCalledWith(expect.objectContaining({ name: "March offer", subject: "Something new for you, {{first_name}}" })))
    expect(toast.success).toHaveBeenCalledWith("Template saved")
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("edits a template in place and shows the live preview and the AI check as it is typed", async () => {
    vi.mocked(api.apiUpdateEmailTemplate).mockResolvedValue({ ...saved[0], subject: "Glow up, {{first_name}}" })
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("button", { name: "Edit Diwali offer" }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByLabelText("Subject")).toHaveValue("Your Diwali glow, {{first_name}}")
    expect(within(dialog).getByRole("region", { name: "Preview" })).toHaveTextContent("Your Diwali glow, Priya")
    await user.clear(within(dialog).getByLabelText("Subject"))
    await user.type(within(dialog).getByLabelText("Subject"), "Glow up, {{{{first_name}}")
    expect(within(dialog).getByRole("region", { name: "Preview" })).toHaveTextContent("Glow up, Priya")
    expect(await within(dialog).findByRole("img", { name: /Score 90 out of 100, good/ })).toBeInTheDocument()
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }))
    await waitFor(() => expect(api.apiUpdateEmailTemplate).toHaveBeenCalledWith("t1", { name: "Diwali offer", subject: "Glow up, {{first_name}}", body: saved[0].body }))
    expect(toast.success).toHaveBeenCalledWith("Template updated")
  })

  it("saves and goes straight to a new campaign with that template", async () => {
    vi.mocked(api.apiUpdateEmailTemplate).mockResolvedValue(saved[0])
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("button", { name: "Edit Diwali offer" }))
    await user.click(await screen.findByRole("button", { name: "Save and start a campaign" }))
    await waitFor(() => expect(push).toHaveBeenCalledWith("/campaigns?channel=email&template=t1"))
  })

  it("keeps the editor open and says why when the name is already taken", async () => {
    vi.mocked(api.apiCreateEmailTemplate).mockRejectedValue(new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, { status: 409, data: { detail: "A template with this name already exists." } } as never))
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("button", { name: "New template" }))
    const dialog = await screen.findByRole("dialog")
    await user.type(within(dialog).getByLabelText("Name"), "Diwali offer")
    await user.type(within(dialog).getByLabelText("Subject"), "Hello")
    await user.type(within(dialog).getByLabelText("Message"), "A message")
    await user.click(within(dialog).getByRole("button", { name: "Save template" }))
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("A template with this name already exists.")
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("asks twice before deleting", async () => {
    vi.mocked(api.apiDeleteEmailTemplate).mockResolvedValue()
    const user = userEvent.setup()
    renderWithQuery(<EmailTemplatesPage />)
    await user.click(await screen.findByRole("button", { name: "Delete Diwali offer" }))
    expect(api.apiDeleteEmailTemplate).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Confirm delete Diwali offer" }))
    await waitFor(() => expect(api.apiDeleteEmailTemplate).toHaveBeenCalledWith("t1"))
  })

  it("is read-only for someone who cannot manage campaigns, but can still use a template", async () => {
    signIn("AGENT", ["campaigns.read"])
    renderWithQuery(<EmailTemplatesPage />)
    await screen.findByRole("list", { name: "My templates" })
    expect(screen.queryByRole("button", { name: "New template" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^Edit / })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Delete / })).not.toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "Use in a campaign" })).toHaveLength(2)
  })

  it("says when templates cannot be loaded", async () => {
    vi.mocked(api.apiListEmailTemplates).mockRejectedValue(new Error("down"))
    renderWithQuery(<EmailTemplatesPage />)
    expect(await screen.findByText("Templates could not be loaded.")).toBeInTheDocument()
  })
})
