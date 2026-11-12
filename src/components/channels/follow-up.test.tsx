import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { FollowUp } from "./follow-up"
import * as channels from "@/lib/api/channels"

vi.mock("@/lib/api/channels", async (orig) => ({ ...(await orig<typeof import("@/lib/api/channels")>()), apiGetFollowUpOptions: vi.fn(), apiSendFollowUp: vi.fn() }))
vi.mock("@/components/ai/ai-write", () => ({ AiWrite: () => null }))

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>)

const everything: channels.FollowUpOptions = {
  customer: { name: "Rahul", phone: "+919800000001", email: "rahul@example.com" },
  whatsapp: { available: true, reason: null, window_open: false, templates: [{ id: "t1", name: "thanks_for_calling", preview: "Hi Rahul, thanks for calling." }] },
  sms: { available: true, reason: null },
  email: { available: true, reason: null },
}

describe("FollowUp", () => {
  beforeEach(() => vi.clearAllMocks())

  it("sends an SMS to the customer after a call", async () => {
    vi.mocked(channels.apiGetFollowUpOptions).mockResolvedValue(everything)
    vi.mocked(channels.apiSendFollowUp).mockResolvedValue({ conversation_id: "c2", channel: "sms", message: {} as never })
    wrap(<FollowUp conversationId="c1" />)
    await userEvent.click(await screen.findByRole("button", { name: /SMS/ }))
    await userEvent.type(screen.getByLabelText("Message"), "Thanks for calling!")
    await userEvent.click(screen.getByRole("button", { name: "Send on SMS" }))
    await waitFor(() => expect(channels.apiSendFollowUp).toHaveBeenCalled())
    expect(vi.mocked(channels.apiSendFollowUp).mock.calls[0]).toEqual(["c1", { via: "sms", text: "Thanks for calling!", subject: undefined, template_id: undefined }])
  })

  it("on WhatsApp, explains the 24-hour rule and needs a template before it can send", async () => {
    vi.mocked(channels.apiGetFollowUpOptions).mockResolvedValue(everything)
    vi.mocked(channels.apiSendFollowUp).mockResolvedValue({ conversation_id: "c3", channel: "whatsapp", message: {} as never })
    wrap(<FollowUp conversationId="c1" />)
    expect(await screen.findByText(/last 24 hours, so WhatsApp only allows an approved template/)).toBeInTheDocument()
    const send = screen.getByRole("button", { name: "Send on WhatsApp" })
    expect(send).toBeDisabled()
    await userEvent.selectOptions(screen.getByLabelText("Approved template"), "t1")
    expect(screen.getByText("Hi Rahul, thanks for calling.")).toBeInTheDocument()
    expect(send).toBeEnabled()
    await userEvent.click(send)
    await waitFor(() => expect(channels.apiSendFollowUp).toHaveBeenCalled())
    expect(vi.mocked(channels.apiSendFollowUp).mock.calls[0][1]).toMatchObject({ via: "whatsapp", template_id: "t1" })
  })

  it("says why a way is not available instead of letting the owner try", async () => {
    vi.mocked(channels.apiGetFollowUpOptions).mockResolvedValue({
      ...everything,
      customer: { name: "Rahul", phone: "+919800000001", email: null },
      email: { available: false, reason: "No email address on file for this customer." },
    })
    wrap(<FollowUp conversationId="c1" />)
    await userEvent.click(await screen.findByRole("button", { name: /Email/ }))
    expect(screen.getByRole("status")).toHaveTextContent("No email address on file for this customer.")
    expect(screen.queryByRole("button", { name: "Send on Email" })).not.toBeInTheDocument()
  })

  it("shows the plain reason when the send is refused, and keeps what was typed", async () => {
    vi.mocked(channels.apiGetFollowUpOptions).mockResolvedValue(everything)
    vi.mocked(channels.apiSendFollowUp).mockRejectedValue(Object.assign(new Error("x"), { isAxiosError: true, response: { status: 422, data: { detail: "Email not sent: the mail server refused it." } } }))
    wrap(<FollowUp conversationId="c1" />)
    await userEvent.click(await screen.findByRole("button", { name: /Email/ }))
    await userEvent.type(screen.getByLabelText("Message"), "Hello")
    await userEvent.click(screen.getByRole("button", { name: "Send on Email" }))
    await waitFor(() => expect(channels.apiSendFollowUp).toHaveBeenCalled())
    expect(screen.getByLabelText("Message")).toHaveValue("Hello")
  })
})
