import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as api from "@/lib/api/post-call"
import type { CallNotification, PostCallSettings } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { fillTemplate, previewSms, smsSegments } from "./preview"
import { PostCallForm } from "./post-call-form"
import { SendLog } from "./send-log"

vi.mock("@/lib/api/post-call")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const settings: PostCallSettings = {
  enabled: false,
  customer_sms: true,
  customer_email: true,
  customer_whatsapp: true,
  staff_email: false,
  staff_emails: [],
  include_summary: true,
  min_call_seconds: 10,
  sms_message: "Thanks for calling {business}. {summary}",
  email_subject: "Thanks for calling {business}",
}

describe("preview helpers", () => {
  it("fills only the three known placeholders and tidies spaces", () => {
    expect(fillTemplate("Hi {name}, {business}: {summary} {other}", { name: "Sam", business: "Salon", summary: "Booked." })).toBe("Hi Sam, Salon: Booked. {other}")
    expect(fillTemplate("Thanks {summary}!", { summary: "" })).toBe("Thanks !")
  })

  it("leaves the summary out of the SMS preview when it is switched off", () => {
    expect(previewSms(settings.sms_message, true, "Apna Salon")).toBe("Thanks for calling Apna Salon. You booked a haircut for today at 3 pm.")
    expect(previewSms(settings.sms_message, false, "Apna Salon")).toBe("Thanks for calling Apna Salon.")
  })

  it("cuts a too-long SMS at the limit and counts billed segments", () => {
    const long = previewSms("{summary}", true)
    expect(long.length).toBeLessThanOrEqual(320)
    expect(previewSms("x".repeat(400), true)).toMatch(/…$/)
    expect(smsSegments("x".repeat(160))).toBe(1)
    expect(smsSegments("x".repeat(161))).toBe(2)
    expect(smsSegments("")).toBe(1)
  })
})

describe("PostCallForm", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
    vi.mocked(api.apiUpdatePostCallSettings).mockImplementation(async (d) => ({ ...settings, ...d }))
  })

  it("offers no SMS, and previews the WhatsApp message", () => {
    renderWithQuery(<PostCallForm initial={settings} business="Apna Salon" canEdit />)
    expect(screen.queryByRole("switch", { name: /SMS/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText("WhatsApp preview")).toHaveTextContent("Thanks for calling Apna Salon. You booked a haircut")
    expect(screen.getByText(/Preview: Thanks for calling Apna Salon/)).toBeInTheDocument()
  })

  it("saves the whole form, team emails parsed into a list", async () => {
    const user = userEvent.setup()
    renderWithQuery(<PostCallForm initial={settings} business="Apna Salon" canEdit />)
    await user.click(screen.getByRole("switch", { name: "Send messages after calls" }))
    await user.click(screen.getByRole("switch", { name: "Email the team after each call" }))
    await user.type(screen.getByLabelText("Send to"), "boss@example.com, ops@example.com")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    await waitFor(() => expect(api.apiUpdatePostCallSettings).toHaveBeenCalledTimes(1))
    expect(vi.mocked(api.apiUpdatePostCallSettings).mock.calls[0][0]).toMatchObject({
      enabled: true,
      staff_email: true,
      staff_emails: ["boss@example.com", "ops@example.com"],
      customer_sms: false, // an old "on" is switched off on save
      min_call_seconds: 10,
    })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Call follow-ups saved"))
  })

  it("won't save an empty team list, a bad email or a silly threshold", async () => {
    const user = userEvent.setup()
    renderWithQuery(<PostCallForm initial={settings} business="X" canEdit />)
    const save = screen.getByRole("button", { name: "Save changes" })
    await user.click(screen.getByRole("switch", { name: "Email the team after each call" }))
    expect(save).toBeDisabled()
    expect(screen.getByText("Add at least one address.")).toBeInTheDocument()
    await user.type(screen.getByLabelText("Send to"), "nope")
    expect(screen.getByText("One of these isn't a valid email.")).toBeInTheDocument()
    await user.clear(screen.getByLabelText("Send to"))
    await user.type(screen.getByLabelText("Send to"), "ok@example.com")
    expect(save).toBeEnabled()

    await user.clear(screen.getByLabelText("Skip calls shorter than (seconds)"))
    expect(save).toBeDisabled()
    await user.type(screen.getByLabelText("Skip calls shorter than (seconds)"), "9000")
    expect(save).toBeDisabled()
    await user.clear(screen.getByLabelText("Skip calls shorter than (seconds)"))
    await user.type(screen.getByLabelText("Skip calls shorter than (seconds)"), "5")
    expect(save).toBeEnabled()
  })

  it("blocks a WhatsApp message that is too short or too long", async () => {
    const user = userEvent.setup()
    renderWithQuery(<PostCallForm initial={settings} business="X" canEdit />)
    const box = screen.getByLabelText("Message")
    await user.clear(box)
    await user.type(box, "Hi")
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled()
    expect(screen.getByText("Write 5 to 320 characters.")).toBeInTheDocument()
  })

  it("hides the message editor when WhatsApp is off, and reports a failed save", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiUpdatePostCallSettings).mockRejectedValue(new Error("no"))
    renderWithQuery(<PostCallForm initial={settings} business="X" canEdit />)
    await user.click(screen.getByRole("switch", { name: "WhatsApp" }))
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
  })

  it("is read-only without permission", () => {
    renderWithQuery(<PostCallForm initial={settings} business="X" canEdit={false} />)
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument()
    expect(screen.getByLabelText("Skip calls shorter than (seconds)")).toBeDisabled()
  })
})

describe("SendLog", () => {
  const item = (over: Partial<CallNotification>): CallNotification => ({
    id: "n1",
    call_id: "c1",
    channel: "sms",
    audience: "customer",
    recipient: "+919699234605",
    status: "sent",
    error: null,
    created_at: "2026-10-20T10:00:00Z",
    ...over,
  })

  it("explains an empty log", () => {
    render(<SendLog items={[]} />)
    expect(screen.getByText(/Nothing yet/)).toBeInTheDocument()
  })

  it("shows who got what and why something didn't go", () => {
    render(<SendLog items={[item({}), item({ id: "n2", channel: "email", audience: "staff", recipient: "boss@example.com", status: "failed", error: "smtp down" }), item({ id: "n3", status: "skipped", error: "Monthly budget used up" })]} />)
    expect(screen.getAllByText(/to customer · \+919699234605/)).toHaveLength(2)
    expect(screen.getByText(/to team · boss@example.com/)).toBeInTheDocument()
    expect(screen.getByText(/smtp down/)).toBeInTheDocument()
    expect(screen.getByText("failed")).toBeInTheDocument()
    expect(screen.getByText(/Monthly budget used up/)).toBeInTheDocument()
  })
})

describe("PostCallForm WhatsApp", () => {
  it("says what WhatsApp after a call still needs", async () => {
    const user = userEvent.setup()
    renderWithQuery(<PostCallForm initial={{ ...settings, customer_whatsapp: false, whatsapp_connected: true, whatsapp_template: null, whatsapp_template_status: null }} business="Apna Salon" canEdit />)
    await user.click(screen.getByRole("switch", { name: "WhatsApp" }))
    expect(screen.getByTestId("whatsapp-readiness")).toHaveTextContent(/After a call/)
  })

  it("shows ready once the template is approved", () => {
    renderWithQuery(<PostCallForm initial={{ ...settings, customer_whatsapp: true, whatsapp_connected: true, whatsapp_template: "call_follow_up", whatsapp_template_status: "APPROVED" }} business="Apna Salon" canEdit />)
    expect(screen.getByTestId("whatsapp-readiness")).toHaveTextContent(/Ready/)
  })
})
