import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Home } from "lucide-react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { sectionsByProduct } from "./nav-config"
import {
  noteSidebarLocation,
  parseSidebarCache,
  productForPath,
  resetSidebarCache,
  selectSidebarProduct,
  sidebarProductSnapshot,
} from "./product-nav"
import { ProductSidebar } from "./product-sidebar"
import type { NavSection } from "./sidebar-nav"

vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...rest }: { href: string; children: React.ReactNode; onClick?: () => void }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}))

const sections: NavSection[] = [{ title: "Email", items: [{ title: "Campaigns", href: "/campaigns?channel=email", icon: Home }] }]

describe("productForPath", () => {
  it("keeps email and WhatsApp on their own pages", () => {
    expect(productForPath("/campaigns", "channel=email")).toBe("email")
    expect(productForPath("/inbox", "channel=whatsapp")).toBe("whatsapp")
    expect(productForPath("/email")).toBe("email")
    expect(productForPath("/whatsapp/templates")).toBe("whatsapp")
    expect(productForPath("/whatsapp/home")).toBe("whatsapp")
    expect(productForPath("/calls")).toBe("calls")
    expect(productForPath("/campaigns", "channel=voice")).toBe("calls")
  })

  it("leaves billing and a single campaign on the sidebar the person already chose", () => {
    expect(productForPath("/billing")).toBeNull()
    expect(productForPath("/agents")).toBeNull()
    expect(productForPath("/crm")).toBeNull()
    expect(productForPath("/settings/security")).toBeNull()
    expect(productForPath("/customers/abc")).toBeNull()
    expect(productForPath("/campaigns/abc")).toBeNull()
    expect(productForPath("/workflows")).toBeNull()
  })
})

describe("sidebar cache", () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetSidebarCache()
  })

  it("ignores a broken saved value", () => {
    expect(parseSidebarCache("nope").product).toBe("calls")
    expect(parseSidebarCache(JSON.stringify({ product: "sms", last: { email: "https://evil" } })).last.email).toBe("/email/home")
  })

  it("remembers the sidebar and the last page inside it", () => {
    expect(selectSidebarProduct("email")).toBe("/email/home")
    noteSidebarLocation("/inbox", "channel=email")
    expect(sidebarProductSnapshot()).toBe("email")
    noteSidebarLocation("/billing", "")
    expect(sidebarProductSnapshot()).toBe("email")
    expect(selectSidebarProduct("email")).toBe("/inbox?channel=email")
    expect(JSON.parse(window.localStorage.getItem("callplus.sidebar") || "{}").product).toBe("email")
  })
})

describe("product sidebars", () => {
  it("lists only that product's pages", () => {
    const titles = (id: "calls" | "email" | "whatsapp") =>
      sectionsByProduct[id].flatMap((section) => section.items.flatMap((item) => (item.children ? item.children.map((child) => child.href) : [item.href])))
    expect(titles("email")).toEqual([
      "/email/home",
      "/email/calendar",
      "/email/analytics",
      "/campaigns?channel=email",
      "/email/autopilot",
      "/inbox?channel=email",
      "/email/audience",
      "/workflows",
      "/email/templates",
      "/email/forms",
      "/email/transactional",
      "/email",
      "/email/deliverability",
      "/email/opt-outs",
      "/email/domain",
      "/team",
      "/integrations",
      "/billing",
      "/settings",
    ])
    expect(titles("email").join(" ")).not.toContain("/calls")
    expect(titles("whatsapp")).toContain("/whatsapp/home")
    expect(titles("whatsapp")).toContain("/whatsapp/templates")
    expect(titles("whatsapp").join(" ")).not.toContain("/email/home")
    expect(titles("calls")).toContain("/live")
    expect(titles("calls")).not.toContain("/inbox?channel=email")
  })
})

describe("ProductSidebar", () => {
  it("switches the sidebar in place", async () => {
    const user = userEvent.setup()
    const onChoose = vi.fn()
    render(<ProductSidebar sections={sections} pathname="/campaigns" search="channel=email" product="email" onNavigate={() => {}} onChoose={onChoose} />)

    expect(screen.getByRole("link", { name: "Campaigns" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Call center" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Email campaigns/ }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Campaigns" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Call center" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "WhatsApp campaigns" }))
    expect(onChoose).toHaveBeenCalledWith("whatsapp")
    expect(screen.queryByRole("button", { name: "Call center" })).not.toBeInTheDocument()
  })
})
