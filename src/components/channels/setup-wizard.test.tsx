import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as channelsApi from "@/lib/api/channels"
import * as endpoints from "@/lib/api/endpoints"
import { renderWithQuery, signIn } from "@/test/utils"
import { SetupWizard, STEPS, stepBlockers } from "./setup-wizard"
import { DEFAULT_DESIGN, newField } from "./widget-design"

vi.mock("@/lib/api/channels")
vi.mock("@/lib/api/endpoints", () => ({ apiGetAIAgents: vi.fn(), apiGetPhoneNumbers: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))
vi.mock("./widget-preview", () => ({
  TemplateThumb: () => <span />,
  WidgetPreview: ({ config, view }: { config: { fields?: { key: string }[] }; view?: string }) => (
    <div data-testid="preview" data-view={view} data-fields={(config.fields ?? []).map((f) => f.key).join(",")} />
  ),
}))

const row = (over: Record<string, unknown> = {}) => ({
  channel: "web_chat" as const,
  label: "Website live chat",
  enabled: false,
  public_key: "KEY123",
  external_id: null,
  ai_agent_id: null,
  config: { title: "Apna Salon", allowed_countries: ["+91"], max_calls_per_day: 20 },
  credentials_set: [],
  webhook_url: null,
  widget_snippet: '<script src="https://api.test/api/v1/channels/webchat/widget.js" data-key="KEY123" async></script>',
  setup_notes: "",
  ...over,
})

function setup(rowOver: Record<string, unknown> = {}, numbers = [{ id: "n1", e164_number: "+13613095598" }, { id: "n2", e164_number: "+912240001234" }]) {
  vi.mocked(channelsApi.apiGetChannelSettings).mockResolvedValue([row(rowOver)])
  vi.mocked(channelsApi.apiUpdateChannelSettings).mockImplementation(async (_c, data) => row({ enabled: data.enabled, config: data.config ?? {} }))
  vi.mocked(channelsApi.apiGetWebChatStatus).mockResolvedValue({ connected: false, sites: [], test_url: "https://api.test/try/KEY123" })
  vi.mocked(endpoints.apiGetAIAgents).mockResolvedValue([{ id: "a1", name: "Receptionist" }] as never)
  vi.mocked(endpoints.apiGetPhoneNumbers).mockResolvedValue(numbers as never)
  return renderWithQuery(<SetupWizard />)
}

const next = async (user: ReturnType<typeof userEvent.setup>, name = /Save and (continue|get the code)/) => user.click(await screen.findByRole("button", { name }))
const lastSave = () => vi.mocked(channelsApi.apiUpdateChannelSettings).mock.calls.at(-1)![1]

describe("stepBlockers", () => {
  it("names what blocks each step", () => {
    expect(stepBlockers(0, { ...DEFAULT_DESIGN, title: " " })).toEqual(["Give your chat a name."])
    expect(stepBlockers(0, { ...DEFAULT_DESIGN, color: "blue" })).toEqual(["Use a colour like #2563eb."])
    expect(stepBlockers(0, DEFAULT_DESIGN)).toEqual([])
    expect(stepBlockers(1, { ...DEFAULT_DESIGN, quick_replies: "1\n2\n3\n4\n5" })).toHaveLength(1)
    expect(stepBlockers(2, { ...DEFAULT_DESIGN, lead_form: true, form_fields: [newField({ key: "q", label: "" })] })).toEqual(["Fix the highlighted questions first."])
    expect(stepBlockers(2, { ...DEFAULT_DESIGN, lead_form: false, form_fields: [newField({ key: "q", label: "" })] })).toEqual([]) // not asked, so not checked
    expect(stepBlockers(3, { ...DEFAULT_DESIGN, allowed_origins: "shop.com" })).toHaveLength(1)
    expect(stepBlockers(4, DEFAULT_DESIGN)).toEqual([])
  })
})

describe("SetupWizard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
  })

  it("starts on the first of five steps with the saved chat filled in", async () => {
    setup()
    expect(await screen.findByRole("heading", { name: /Step 1: Look and feel/ })).toBeInTheDocument()
    expect(screen.getByLabelText("Chat name")).toHaveValue("Apna Salon")
    expect(within(screen.getByRole("navigation", { name: "Setup steps" })).getAllByRole("button")).toHaveLength(STEPS.length)
    expect(screen.getByRole("button", { name: /Install/ })).toBeDisabled() // not reached yet
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled()
    expect(screen.getByTestId("preview")).toHaveAttribute("data-view", "chat")
  })

  it("won't continue without a name, and says why", async () => {
    const user = userEvent.setup()
    setup()
    await user.clear(await screen.findByLabelText("Chat name"))
    expect(screen.getByRole("button", { name: /Save and continue/ })).toBeDisabled()
    expect(screen.getByRole("alert")).toHaveTextContent("Give your chat a name.")
    expect(channelsApi.apiUpdateChannelSettings).not.toHaveBeenCalled()
  })

  it("saves each step, keeping the settings it doesn't show", async () => {
    const user = userEvent.setup()
    setup()
    await user.selectOptions(await screen.findByLabelText("AI agent that replies"), "a1")
    await next(user)
    await waitFor(() => expect(channelsApi.apiUpdateChannelSettings).toHaveBeenCalledTimes(1))
    const [channel, data] = vi.mocked(channelsApi.apiUpdateChannelSettings).mock.calls[0]
    expect(channel).toBe("web_chat")
    expect(data).toMatchObject({ ai_agent_id: "a1", enabled: false })
    expect(data.config).toMatchObject({ title: "Apna Salon", allowed_countries: ["+91"], max_calls_per_day: 20 }) // untouched by the wizard
    expect(await screen.findByRole("heading", { name: /Step 2: Answers/ })).toBeInTheDocument()
  })

  it("lets you go back to a step you've been to, but not skip ahead", async () => {
    const user = userEvent.setup()
    setup()
    await next(user)
    await screen.findByRole("heading", { name: /Step 2/ })
    expect(screen.getByRole("button", { name: /Questions/ })).toBeDisabled()
    await user.click(screen.getByRole("button", { name: /Look and feel/ }))
    expect(await screen.findByRole("heading", { name: /Step 1/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Answers/ })).toBeEnabled()
  })

  it("lets visitors' questions be designed, and shows the form in the preview", async () => {
    const user = userEvent.setup()
    setup()
    await next(user)
    await next(user)
    await screen.findByRole("heading", { name: /Step 3: Questions/ })
    expect(screen.getByTestId("preview")).toHaveAttribute("data-view", "chat") // no form yet
    await user.click(screen.getByRole("switch", { name: /Ask visitors for their details/ }))
    expect(screen.getByText(/classic form/)).toBeInTheDocument()
    expect(screen.getByTestId("preview")).toHaveAttribute("data-view", "lead")
    expect(screen.getByTestId("preview")).toHaveAttribute("data-fields", "name,phone,email,interest")
    await user.click(screen.getByRole("button", { name: /Enquiry/ }))
    expect(screen.getByTestId("preview")).toHaveAttribute("data-fields", "name,phone,service,message")
    await next(user, /Save and get the code/)
    await waitFor(() => expect(channelsApi.apiUpdateChannelSettings).toHaveBeenCalledTimes(3))
    const config = lastSave().config as { form_fields: { key: string; maps_to: string }[]; lead_form: boolean }
    expect(config.lead_form).toBe(true)
    expect(config.form_fields.map((f) => f.key)).toEqual(["name", "phone", "service", "message"])
    expect(config.form_fields.find((f) => f.key === "phone")?.maps_to).toBe("phone")
  })

  it("holds you on the questions step while a question is incomplete", async () => {
    const user = userEvent.setup()
    setup({ config: { lead_form: true, form_fields: [{ key: "q", label: "", type: "text" }] } })
    await next(user)
    await next(user)
    await screen.findByRole("heading", { name: /Step 3/ })
    expect(screen.getByRole("button", { name: /Save and get the code/ })).toBeDisabled()
    expect(screen.getAllByRole("alert").some((a) => /Fix the highlighted/.test(a.textContent ?? ""))).toBe(true)
  })

  it("offers the call-me settings, with the business's numbers to call from", async () => {
    const user = userEvent.setup()
    setup()
    await next(user)
    await next(user)
    await user.click(await screen.findByRole("switch", { name: /ask the AI agent to call them/ }))
    const from = screen.getByLabelText("Call visitors from")
    expect(within(from).getAllByRole("option").map((o) => o.textContent)).toEqual(["Choose automatically (recommended)", "+13613095598", "+912240001234"])
    await user.selectOptions(from, "+912240001234")
    await next(user, /Save and get the code/)
    await waitFor(() => expect(lastSave().config).toMatchObject({ call_me: true, call_from_number: "+912240001234" }))
  })

  it("explains what happens when there is no number to call from", async () => {
    const user = userEvent.setup()
    setup({}, [])
    await next(user)
    await next(user)
    await user.click(await screen.findByRole("switch", { name: /ask the AI agent to call them/ }))
    expect(await screen.findByText(/no phone number yet/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Add a number" })).toHaveAttribute("href", "/phone-numbers")
  })

  it("switches the chat on when you reach install, so the code and the check work", async () => {
    const user = userEvent.setup()
    setup({ enabled: false })
    await next(user)
    await next(user)
    await next(user, /Save and get the code/)
    await screen.findByRole("heading", { name: /Step 4: Install/ })
    expect(lastSave()).toMatchObject({ enabled: true })
    expect(screen.getByText(/data-key="KEY123"/)).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "WordPress" })).toBeInTheDocument()
  })

  it("shows when a real website has loaded the chat", async () => {
    const user = userEvent.setup()
    setup({ enabled: true })
    vi.mocked(channelsApi.apiGetWebChatStatus).mockResolvedValue({ connected: true, sites: [{ site: "https://www.mysalon.com", last_seen_at: new Date().toISOString() }], test_url: null })
    for (let i = 0; i < 3; i++) await next(user, i === 2 ? /Save and get the code/ : /Save and continue/)
    expect(await screen.findByText(/Connected\. Your website is showing the chat/)).toBeInTheDocument()
    expect(screen.getByText(/https:\/\/www\.mysalon\.com/)).toBeInTheDocument()
  })

  it("blocks a website address that would lock your own site out", async () => {
    const user = userEvent.setup()
    setup({ enabled: true })
    for (let i = 0; i < 3; i++) await next(user, i === 2 ? /Save and get the code/ : /Save and continue/)
    await user.type(await screen.findByLabelText(/Only these websites/), "mysalon.com")
    expect(screen.getAllByRole("alert").some((a) => /isn.t a website address/.test(a.textContent ?? ""))).toBe(true)
    expect(screen.getByRole("button", { name: /Save and continue/ })).toBeDisabled()
  })

  it("finishes with a summary, and can leave the chat switched off", async () => {
    const user = userEvent.setup()
    setup({ enabled: true, ai_agent_id: "a1" })
    for (let i = 0; i < 4; i++) await next(user, i === 2 ? /Save and get the code/ : /Save and continue/)
    await screen.findByRole("heading", { name: /Step 5: Go live/ })
    const summary = screen.getByRole("list", { name: "Summary" })
    expect(within(summary).getByText("Receptionist")).toBeInTheDocument()
    expect(within(summary).getByText("Not seen on a website yet")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Chat leads" })).toHaveAttribute("href", "/crm/chat-leads")
    await user.click(screen.getByRole("switch", { name: "Chat is live on my website" }))
    await user.click(screen.getByRole("button", { name: "Finish" }))
    await waitFor(() => expect(lastSave()).toMatchObject({ enabled: false }))
    expect(toast.success).toHaveBeenCalledWith("Saved. Your chat is switched off")
  })

  it("warns in the summary when no AI agent will reply", async () => {
    const user = userEvent.setup()
    setup({ enabled: true })
    for (let i = 0; i < 4; i++) await next(user, i === 2 ? /Save and get the code/ : /Save and continue/)
    expect(await screen.findByText("Pick an AI agent in step 1 for instant answers.")).toBeInTheDocument()
  })

  it("stays put and says so when saving fails", async () => {
    const user = userEvent.setup()
    setup()
    vi.mocked(channelsApi.apiUpdateChannelSettings).mockRejectedValue(new Error("nope"))
    await next(user)
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(screen.getByRole("heading", { name: /Step 1/ })).toBeInTheDocument()
  })

  it("lets people without permission look, but never saves for them", async () => {
    const user = userEvent.setup()
    signIn("AGENT", [])
    setup()
    expect(await screen.findByText(/only people who manage integrations can change/)).toBeInTheDocument()
    expect(screen.getByLabelText("Chat name")).toBeDisabled()
    await next(user)
    expect(await screen.findByRole("heading", { name: /Step 2/ })).toBeInTheDocument()
    expect(channelsApi.apiUpdateChannelSettings).not.toHaveBeenCalled()
  })
})
