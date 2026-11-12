import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { EmailCampaignStat } from "@/lib/api/email-studio"
import { EmailCampaignList } from "./campaign-list"
import { EmailGetStarted } from "./get-started"
import { renderWithQuery } from "@/test/utils"
import * as mailbox from "@/lib/api/mailbox"

const stat = (over: Partial<EmailCampaignStat>): EmailCampaignStat => ({ id: "c1", name: "x", status: "completed", scheduled_at: null, created_at: "", sent: 0, failed: 0, pending: 0, opened: 0, clicked: 0, ...over })
const campaigns = [
  { id: "c1", name: "Diwali offer", status: "completed", email_subject: "Your Diwali glow", scheduled_at: null },
  { id: "c2", name: "New range", status: "draft", email_subject: null, scheduled_at: "2026-11-20T10:00:00Z" },
  { id: "c3", name: "Paused one", status: "paused", email_subject: "Hello", scheduled_at: null },
  { id: "c4", name: "Live one", status: "running", email_subject: "Now", scheduled_at: null },
]
const handlers = () => ({ onLaunch: vi.fn(), onPause: vi.fn(), onResume: vi.fn() })

describe("EmailCampaignList", () => {
  it("shows how each sent campaign did, and how many are lined up for one that has not started", () => {
    render(<EmailCampaignList campaigns={campaigns} canManage busy={false} {...handlers()} stats={[stat({ id: "c1", sent: 40, opened: 20, clicked: 5 }), stat({ id: "c2", pending: 12 })]} />)
    const sent = screen.getByText("Diwali offer").closest("li") as HTMLElement
    expect(sent).toHaveTextContent("50%")
    expect(sent).toHaveTextContent("13%")
    expect(sent).toHaveTextContent("Your Diwali glow")
    const draft = screen.getByText("New range").closest("li") as HTMLElement
    expect(draft).toHaveTextContent("12 people lined up")
    expect(draft).toHaveTextContent("No subject yet")
    expect(screen.getByText("Paused one").closest("li")).toHaveTextContent("No one added yet")
  })

  it("says when each campaign sends, and never promises a start to one that has finished", () => {
    render(<EmailCampaignList campaigns={campaigns} canManage busy={false} {...handlers()} stats={[]} />)
    expect(screen.getByText("Diwali offer").closest("li")).toHaveTextContent("Finished")
    expect(screen.getByText("Diwali offer").closest("li")).not.toHaveTextContent("when you start it")
    expect(screen.getByText("New range").closest("li")).toHaveTextContent(/Sends .*2026/)
    expect(screen.getByText("Paused one").closest("li")).toHaveTextContent("Paused")
    expect(screen.getByText("Live one").closest("li")).toHaveTextContent("Sending now")
  })

  it("offers the right action for each state and reports which campaign it is for", async () => {
    const h = handlers()
    const user = userEvent.setup()
    render(<EmailCampaignList campaigns={campaigns} stats={[]} canManage busy={false} {...h} />)
    await user.click(within(screen.getByText("New range").closest("li") as HTMLElement).getByRole("button", { name: "Launch" }))
    await user.click(within(screen.getByText("Paused one").closest("li") as HTMLElement).getByRole("button", { name: "Resume" }))
    await user.click(within(screen.getByText("Live one").closest("li") as HTMLElement).getByRole("button", { name: "Pause" }))
    expect([h.onLaunch.mock.calls[0][0], h.onResume.mock.calls[0][0], h.onPause.mock.calls[0][0]]).toEqual(["c2", "c3", "c4"])
    expect(within(screen.getByText("Diwali offer").closest("li") as HTMLElement).queryByRole("button")).not.toBeInTheDocument()
  })

  it("hides the actions from someone who cannot manage campaigns but still links to each one", () => {
    render(<EmailCampaignList campaigns={campaigns} stats={[]} canManage={false} busy={false} {...handlers()} />)
    expect(screen.queryByRole("button", { name: "Launch" })).not.toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "Open" })[0]).toHaveAttribute("href", "/campaigns/c1")
  })
})

describe("EmailGetStarted", () => {
  const box = (over: Partial<mailbox.Mailbox> = {}): mailbox.Mailbox => ({ mode: null, from_email: null, from_name: null, status: null, last_error: null, smtp_host: null, smtp_port: null, smtp_username: null, smtp_use_tls: true, imap_host: null, imap_port: null, imap_username: null, imap_use_ssl: true, has_imap: false, gmail_connected: false, microsoft_connected: false, gmail_configured: true, microsoft_configured: true, ...over })

  it("marks the sender step as next until a mailbox is connected, then as done", async () => {
    vi.spyOn(mailbox, "apiGetMailbox").mockResolvedValue(box())
    const { unmount } = renderWithQuery(<EmailGetStarted canManage onNew={() => {}} />)
    const first = (await screen.findByText("Choose where mail is sent from")).closest("li") as HTMLElement
    expect(first).toHaveAttribute("aria-current", "step")
    expect(first).toHaveTextContent("Step 1")
    unmount()
    vi.spyOn(mailbox, "apiGetMailbox").mockResolvedValue(box({ status: "connected", from_email: "hi@lotus.example.com", mode: "gmail" }))
    renderWithQuery(<EmailGetStarted canManage onNew={() => {}} />)
    expect(await screen.findByText("Sending as hi@lotus.example.com.")).toBeInTheDocument()
    expect(screen.getByText("Choose where mail is sent from").closest("li")).toHaveTextContent("Done")
    expect(screen.getByText("Write it, or let the AI").closest("li")).toHaveAttribute("aria-current", "step")
  })

  it("starts a campaign, and points to autopilot and templates", async () => {
    vi.spyOn(mailbox, "apiGetMailbox").mockResolvedValue(box())
    const onNew = vi.fn()
    const user = userEvent.setup()
    renderWithQuery(<EmailGetStarted canManage onNew={onNew} />)
    await user.click(await screen.findByRole("button", { name: /Write my first campaign/ }))
    expect(onNew).toHaveBeenCalled()
    expect(screen.getByRole("link", { name: /let autopilot send one every week/ })).toHaveAttribute("href", "/email/autopilot")
    expect(screen.getByRole("link", { name: "Start from a template" })).toHaveAttribute("href", "/email/templates")
  })

  it("offers no create button to someone who cannot manage campaigns", async () => {
    vi.spyOn(mailbox, "apiGetMailbox").mockResolvedValue(box())
    renderWithQuery(<EmailGetStarted canManage={false} onNew={() => {}} />)
    await screen.findByText("Send your first email campaign")
    expect(screen.queryByRole("button", { name: /Write my first campaign/ })).not.toBeInTheDocument()
  })
})
