import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/mailbox"
import { renderWithQuery } from "@/test/utils"
import { MailboxCard } from "./mailbox-card"

vi.mock("@/lib/api/mailbox", async (orig) => {
  const real = await orig<typeof import("@/lib/api/mailbox")>()
  return { ...real, apiGetMailbox: vi.fn(), apiDisconnectMailbox: vi.fn(), apiUseOAuthMailbox: vi.fn(), apiConnectSmtpMailbox: vi.fn(), startMailboxOAuth: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const empty: api.Mailbox = {
  mode: null, from_email: null, from_name: null, status: null, last_error: null,
  smtp_host: null, smtp_port: null, smtp_username: null, smtp_use_tls: true,
  imap_host: null, imap_port: null, imap_username: null, imap_use_ssl: true, has_imap: false,
  gmail_connected: false, microsoft_connected: false, gmail_configured: true, microsoft_configured: true,
}
const connected: api.Mailbox = { ...empty, mode: "gmail", from_email: "hello@lotus.example.com", from_name: "Lotus Salon", status: "connected", gmail_connected: true }

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.apiGetMailbox).mockResolvedValue(empty)
})

describe("MailboxCard", () => {
  it("offers Gmail or your own mail server when nothing is connected, and no Microsoft", async () => {
    vi.mocked(api.startMailboxOAuth).mockResolvedValue(undefined as never)
    const user = userEvent.setup()
    renderWithQuery(<MailboxCard canManage />)
    expect(await screen.findByText("Not connected")).toBeInTheDocument()
    expect(screen.queryByText(/Microsoft/)).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Enter SMTP and IMAP" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Integrations > Email" })).toHaveAttribute("href", "/integrations#int-email_sender")
    await user.click(screen.getByRole("button", { name: "Connect Gmail" }))
    await waitFor(() => expect(api.startMailboxOAuth).toHaveBeenCalledWith("gmail"))
  })

  it("says plainly when Google sign-in is not switched on, instead of showing a dead button", async () => {
    vi.mocked(api.apiGetMailbox).mockResolvedValue({ ...empty, gmail_configured: false, microsoft_configured: false })
    renderWithQuery(<MailboxCard canManage />)
    expect(await screen.findAllByText("Not switched on for this platform yet")).toHaveLength(1)
    expect(screen.queryByRole("button", { name: "Connect Gmail" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Enter SMTP and IMAP" })).toBeEnabled()
    expect(screen.getByText(/Google sign-in is not switched on yet\. The quickest option that always works/)).toBeInTheDocument()
  })

  it("shows who it sends as and keeps the choices out of the way until asked", async () => {
    vi.mocked(api.apiGetMailbox).mockResolvedValue(connected)
    const user = userEvent.setup()
    renderWithQuery(<MailboxCard canManage />)
    expect(await screen.findByText("Connected")).toBeInTheDocument()
    expect(screen.getByText(/Lotus Salon <hello@lotus.example.com>/)).toBeInTheDocument()
    expect(screen.getByText(/through Gmail/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Enter SMTP and IMAP" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Change" }))
    expect(screen.getByRole("button", { name: "Enter SMTP and IMAP" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Use Gmail" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Done" }))
    expect(screen.queryByRole("button", { name: "Enter SMTP and IMAP" })).not.toBeInTheDocument()
  })

  it("disconnects", async () => {
    vi.mocked(api.apiGetMailbox).mockResolvedValue(connected)
    vi.mocked(api.apiDisconnectMailbox).mockResolvedValue(undefined as never)
    const user = userEvent.setup()
    renderWithQuery(<MailboxCard canManage />)
    await user.click(await screen.findByRole("button", { name: "Disconnect" }))
    await waitFor(() => expect(api.apiDisconnectMailbox).toHaveBeenCalled())
  })

  it("surfaces a sending problem as an alert", async () => {
    vi.mocked(api.apiGetMailbox).mockResolvedValue({ ...connected, last_error: "Google asked you to sign in again." })
    renderWithQuery(<MailboxCard canManage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("Google asked you to sign in again.")
  })

  it("is read-only for someone who cannot manage campaigns", async () => {
    renderWithQuery(<MailboxCard canManage={false} />)
    expect(await screen.findByText("Not connected")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Connect Gmail" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Disconnect" })).not.toBeInTheDocument()
  })
})
