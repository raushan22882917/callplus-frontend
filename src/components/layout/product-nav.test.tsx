import { render, screen } from "@testing-library/react"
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

const sections: NavSection[] = [{ title: "Main", items: [{ title: "Campaigns", href: "/campaigns?channel=email", icon: Home }] }]

describe("productForPath", () => {
  it("puts calls, WhatsApp and email pages in the one call center sidebar", () => {
    expect(productForPath("/calls")).toBe("calls")
    expect(productForPath("/campaigns")).toBe("calls")
    expect(productForPath("/inbox")).toBe("calls")
    expect(productForPath("/email")).toBe("calls")
    expect(productForPath("/email/home")).toBe("calls")
    expect(productForPath("/whatsapp/templates")).toBe("calls")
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
    expect(parseSidebarCache(JSON.stringify({ product: "sms", last: { calls: "https://evil" } })).last.calls).toBe("/dashboard")
    // Someone who last used the old WhatsApp or email sidebar lands in the call center.
    expect(parseSidebarCache(JSON.stringify({ product: "whatsapp" })).product).toBe("calls")
    expect(parseSidebarCache(JSON.stringify({ product: "email" })).product).toBe("calls")
  })

  it("remembers the last page", () => {
    noteSidebarLocation("/inbox", "channel=email")
    expect(sidebarProductSnapshot()).toBe("calls")
    noteSidebarLocation("/billing", "")
    expect(selectSidebarProduct("calls")).toBe("/inbox?channel=email")
    expect(JSON.parse(window.localStorage.getItem("callplus.sidebar") || "{}").product).toBe("calls")
  })
})

describe("the one sidebar", () => {
  it("holds calls, WhatsApp and email, each address once", () => {
    expect(Object.keys(sectionsByProduct)).toEqual(["calls"])
    const hrefs = sectionsByProduct.calls.flatMap((section) => section.items.flatMap((item) => (item.children ? item.children.map((child) => child.href) : [item.href])))
    expect(hrefs).toEqual(expect.arrayContaining([
      "/live",
      "/whatsapp",
      "/whatsapp/templates",
      "/inbox?channel=whatsapp",
      "/email/home",
      "/campaigns?channel=email",
      "/inbox?channel=email",
      "/email",
      "/email/domain",
    ]))
    expect(new Set(hrefs).size).toBe(hrefs.length)
  })
})

describe("ProductSidebar", () => {
  it("shows the pages with no product switcher", () => {
    render(<ProductSidebar sections={sections} pathname="/campaigns" search="channel=email" product="calls" onNavigate={() => {}} onChoose={() => {}} />)
    expect(screen.getByRole("link", { name: "Campaigns" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Call center/ })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Email campaigns/ })).not.toBeInTheDocument()
  })
})
