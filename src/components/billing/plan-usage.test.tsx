import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import type { Entitlements } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { FreePlanBanner, PlanUsagePanel } from "./plan-usage"

vi.mock("@/lib/api/endpoints")
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))

beforeEach(() => vi.clearAllMocks())

const meter = (key: string, label: string, used: number, limit: number | null, period: "lifetime" | "month" | "total", unit: "min" | "msg" | "count" = "count") => ({
  key,
  label,
  unit,
  used,
  limit,
  remaining: limit === null ? null : Math.max(limit - used, 0),
  percent: limit ? Math.min((used / limit) * 100, 100) : null,
  period,
})

const free = (minutesUsed = 3): Entitlements => ({
  tier: "free",
  name: "Free",
  is_free: true,
  max_call_seconds: 300,
  max_concurrent_calls: 1,
  daily_outbound_calls: 5,
  campaigns: false,
  recording: false,
  allow_overage: false,
  price_month_inr: 0,
  meters: [
    meter("ai_minutes", "AI call minutes", minutesUsed, 10, "lifetime", "min"),
    meter("whatsapp_messages", "WhatsApp messages", 12, 50, "lifetime", "msg"),
    meter("agents", "AI agents", 1, 1, "total"),
  ],
})

const growth = (): Entitlements => ({
  ...free(),
  tier: "growth",
  name: "Growth",
  is_free: false,
  max_call_seconds: 1800,
  campaigns: true,
  recording: true,
  meters: [meter("ai_minutes", "AI call minutes", 400, 1500, "month", "min")],
})

describe("FreePlanBanner", () => {
  it("tells a free workspace how many call minutes are left and links to upgrade", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(free(3))
    renderWithQuery(<FreePlanBanner />)
    expect(await screen.findByText(/7 of 10 call minutes left/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Upgrade/ })).toHaveAttribute("href", "/billing#plans")
  })

  it("says so plainly once every free minute is used", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(free(10))
    renderWithQuery(<FreePlanBanner />)
    expect(await screen.findByText(/all 10 call minutes used/)).toBeInTheDocument()
  })

  it("shows nothing on a paid plan", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(growth())
    const { container } = renderWithQuery(<FreePlanBanner />)
    await vi.waitFor(() => expect(endpoints.apiGetEntitlements).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it("does not even ask for people who cannot manage billing", () => {
    signIn("AGENT", [])
    const { container } = renderWithQuery(<FreePlanBanner />)
    expect(endpoints.apiGetEntitlements).not.toHaveBeenCalled()
    expect(container).toBeEmptyDOMElement()
  })
})

describe("PlanUsagePanel", () => {
  it("shows each allowance with what is used, and what the plan leaves out", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(free(3))
    renderWithQuery(<PlanUsagePanel />)

    expect(await screen.findByText("Your plan")).toBeInTheDocument()
    expect(screen.getByText("Free")).toBeInTheDocument()
    expect(screen.getByText("3 / 10 min")).toBeInTheDocument()
    expect(screen.getByText("12 / 50 messages")).toBeInTheDocument()
    expect(screen.getAllByText("in total").length).toBeGreaterThan(0)
    expect(screen.getByText("Calls up to 5 min each")).toBeInTheDocument()
    // campaigns and recording are not part of the free plan: shown, but muted
    expect(screen.getByText("Outbound campaigns")).toHaveClass("text-stone-400")
    expect(screen.getByText("Call recording")).toHaveClass("text-stone-400")
    expect(screen.queryByText(/used all/)).not.toBeInTheDocument()
  })

  it("warns that new calls will not be answered when the free minutes are gone", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(free(10))
    renderWithQuery(<PlanUsagePanel />)
    expect(await screen.findByText(/You have used all 10 call minutes on the free plan/)).toBeInTheDocument()
  })

  it("shows monthly allowances and no upgrade nudge on a paid plan", async () => {
    signIn("OWNER", ["billing.manage"])
    vi.mocked(endpoints.apiGetEntitlements).mockResolvedValue(growth())
    renderWithQuery(<PlanUsagePanel />)
    expect(await screen.findByText("400 / 1,500 min")).toBeInTheDocument()
    expect(screen.getByText("this month")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: /Upgrade/ })).not.toBeInTheDocument()
    expect(screen.getByText("Outbound campaigns")).not.toHaveClass("text-stone-400")
  })
})
