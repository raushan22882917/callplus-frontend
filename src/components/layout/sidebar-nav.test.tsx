import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Code2, Home, Settings } from "lucide-react"
import { describe, expect, it, vi } from "vitest"
import { sectionsByProduct } from "./nav-config"
import { SidebarNav, activeHref, filterNav, type NavSection } from "./sidebar-nav"

vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...rest }: { href: string; children: React.ReactNode; onClick?: () => void }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}))

const sections: NavSection[] = [
  { title: "Overview", items: [{ title: "Dashboard", href: "/dashboard", icon: Home }] },
  {
    title: "Setup",
    items: [
      { title: "Team", href: "/team", icon: Home, permission: "users.read" },
      {
        title: "Development",
        icon: Code2,
        children: [
          { title: "Developers", href: "/developers", icon: Code2, permission: "integrations.manage" },
          { title: "Integrations", href: "/integrations", icon: Code2, permission: "integrations.read" },
          { title: "Integrations Hub", href: "/integrations/hub", icon: Code2, permission: "integrations.read" },
        ],
      },
      {
        title: "Settings",
        icon: Settings,
        children: [{ title: "Security", href: "/settings/security", icon: Settings, permission: "settings.manage" }],
      },
    ],
  },
]

const everything = () => true

describe("filterNav", () => {
  it("keeps everything for someone who may see everything", () => {
    expect(filterNav(sections, everything)).toEqual(sections)
  })

  it("hides pages and whole groups the person may not open", () => {
    const can = (p: string) => p === "integrations.read"
    const visible = filterNav(sections, can)
    const setup = visible.find((s) => s.title === "Setup")!
    expect(setup.items.map((i) => i.title)).toEqual(["Development"]) // no Team, and Settings has nothing left
    const dev = setup.items[0]
    expect(dev.children?.map((c) => c.title)).toEqual(["Integrations", "Integrations Hub"])
  })

  it("drops a section that ends up empty", () => {
    expect(filterNav(sections, () => false).map((s) => s.title)).toEqual(["Overview"])
  })

  it("does not change the original", () => {
    filterNav(sections, () => false)
    expect(sections[1].items).toHaveLength(3)
  })
})

describe("activeHref", () => {
  it("picks the most specific page, so neighbours are not both highlighted", () => {
    expect(activeHref("/integrations/hub", sections)).toBe("/integrations/hub")
    expect(activeHref("/integrations", sections)).toBe("/integrations")
    expect(activeHref("/integrations/hub/connect", sections)).toBe("/integrations/hub")
    expect(activeHref("/settings/security", sections)).toBe("/settings/security")
  })

  it("matches pages below a section but not look-alikes", () => {
    expect(activeHref("/developers/keys", sections)).toBe("/developers")
    expect(activeHref("/developersx", sections)).toBeNull()
    expect(activeHref("/nowhere", sections)).toBeNull()
  })

  it("keeps the dashboard to itself", () => {
    expect(activeHref("/dashboard", sections)).toBe("/dashboard")
    expect(activeHref("/dashboard/extra", sections)).toBeNull()
  })

  it("lets a filtered inbox win over the shared inbox", () => {
    const messages: NavSection[] = [
      {
        title: "Messages",
        items: [
          { title: "Inbox", href: "/inbox", icon: Home },
          {
            title: "WhatsApp",
            icon: Home,
            children: [{ title: "Chats", href: "/inbox?channel=whatsapp", icon: Home }],
          },
        ],
      },
    ]
    expect(activeHref("/inbox", messages, "channel=whatsapp")).toBe("/inbox?channel=whatsapp")
    expect(activeHref("/inbox", messages, "")).toBe("/inbox")
    expect(activeHref("/inbox", messages, "channel=email")).toBe("/inbox")
  })
})

describe("SidebarNav", () => {
  it("keeps groups closed until clicked, so the list stays short", () => {
    render(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={() => {}} />)
    expect(screen.getByRole("button", { name: "Development" })).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument()
  })

  it("opens a group on click and closes it again", async () => {
    const user = userEvent.setup()
    render(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={() => {}} />)
    const button = screen.getByRole("button", { name: "Development" })

    await user.click(button)
    expect(button).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("link", { name: "Developers" })).toHaveAttribute("href", "/developers")
    expect(screen.getByRole("link", { name: "Integrations Hub" })).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Development" })).toBeInTheDocument()

    await user.click(button)
    expect(button).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
  })

  it("opens by itself on one of its pages, with only that page highlighted", () => {
    render(<SidebarNav sections={sections} pathname="/integrations/hub" onNavigate={() => {}} />)
    expect(screen.getByRole("button", { name: "Development" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("link", { name: "Integrations Hub" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Integrations" })).not.toHaveAttribute("aria-current")
    expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute("aria-expanded", "false")
  })

  it("opens when you navigate into the group, and stays open if you click away", async () => {
    const user = userEvent.setup()
    const { rerender } = render(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={() => {}} />)
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
    rerender(<SidebarNav sections={sections} pathname="/developers" onNavigate={() => {}} />)
    expect(screen.getByRole("link", { name: "Developers" })).toHaveAttribute("aria-current", "page")
    rerender(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={() => {}} />)
    expect(screen.getByRole("link", { name: "Developers" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Development" }))
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
  })

  it("lets the person collapse the group they are on", async () => {
    const user = userEvent.setup()
    render(<SidebarNav sections={sections} pathname="/developers" onNavigate={() => {}} />)
    await user.click(screen.getByRole("button", { name: "Development" }))
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
  })

  it("keeps section pages listed under a label, and only folders open and close", () => {
    render(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={() => {}} />)
    expect(screen.getByText("Setup")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Setup" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Team" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Development" })).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByRole("button", { name: "Collapse all" })).not.toBeInTheDocument()
  })

  it("opens the Email menu on an email page in the one sidebar", () => {
    render(<SidebarNav sections={sectionsByProduct.calls} pathname="/campaigns" search="channel=email" onNavigate={() => {}} />)
    expect(screen.getByRole("button", { name: "Email" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("link", { name: "Send email" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Email setup" })).toHaveAttribute("href", "/email")
    expect(screen.queryByRole("link", { name: "Email reports" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "WhatsApp" })).toHaveAttribute("aria-expanded", "false")
  })

  it("keeps the Dialer under Automation, with no separate Telephony group", () => {
    render(<SidebarNav sections={sectionsByProduct.calls} pathname="/telephony/dialer" onNavigate={() => {}} />)
    expect(screen.getByRole("button", { name: "Automation" })).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByRole("link", { name: "Dialer" })).toHaveAttribute("aria-current", "page")
    expect(screen.queryByRole("button", { name: "Telephony" })).not.toBeInTheDocument()
    const hrefs = sectionsByProduct.calls.flatMap((s) => s.items.flatMap((i) => (i.children ?? [i]).map((c) => c.href)))
    for (const gone of ["/telephony/ivr", "/telephony/queues", "/telephony/sip"]) expect(hrefs).not.toContain(gone)
  })

  it("opens a menu beside the icon when the sidebar is collapsed", async () => {
    const user = userEvent.setup()
    render(<SidebarNav sections={sections} pathname="/dashboard" collapsed onNavigate={() => {}} />)
    expect(screen.queryByRole("link", { name: "Developers" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Development" }))
    expect(screen.getByRole("link", { name: "Developers" })).toHaveAttribute("href", "/developers")
    expect(screen.getByRole("group", { name: "Development" })).toBeInTheDocument()
  })

  it("tells the shell to close the mobile menu when a page is chosen", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<SidebarNav sections={sections} pathname="/dashboard" onNavigate={onNavigate} />)
    await user.click(screen.getByRole("button", { name: "Development" }))
    await user.click(screen.getByRole("link", { name: "Developers" }))
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })
})
