import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as costApi from "@/lib/api/cost-controls"
import type { CostControls, CostStatus } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { BudgetBanner } from "./budget-banner"
import { BudgetMeter } from "./budget-meter"
import { budgetTone, money, parseLimit } from "./format"
import { LimitsForm } from "./limits-form"

vi.mock("@/lib/api/cost-controls")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))

const status = (over: Partial<CostStatus> = {}): CostStatus => ({
  period: "2026-10",
  currency: "INR",
  spend: 1200,
  budget: 5000,
  percent_used: 24,
  level: 0,
  forecast: 3000,
  outbound_paused: false,
  outbound_today: 12,
  daily_outbound_call_cap: 100,
  outbound_in_flight: 2,
  max_concurrent_outbound: 5,
  ...over,
})

const controls: CostControls = {
  monthly_budget: 5000,
  alert_thresholds: [50, 80, 100],
  alert_emails: ["boss@example.com"],
  pause_outbound_at_budget: false,
  daily_outbound_call_cap: null,
  max_concurrent_outbound: null,
}

describe("format helpers", () => {
  it("formats money and falls back for an unknown currency code", () => {
    expect(money(1234.5, "INR")).toContain("1,234.50")
    expect(money(10, "???")).toBe("??? 10.00")
  })

  it("reads limits: blank means no limit, anything else is a number", () => {
    expect(parseLimit("")).toBeNull()
    expect(parseLimit("  ")).toBeNull()
    expect(parseLimit("250")).toBe(250)
    expect(parseLimit("abc")).toBeNaN()
  })

  it("turns amber at 80% and red at 100%", () => {
    expect(budgetTone(null)).toBe("ok")
    expect(budgetTone(79.9)).toBe("ok")
    expect(budgetTone(80)).toBe("warn")
    expect(budgetTone(100)).toBe("danger")
  })
})

describe("BudgetMeter", () => {
  it("shows spend, budget and how full the bar is", () => {
    render(<BudgetMeter status={status()} thresholds={[50, 80, 100]} />)
    expect(screen.getByText("24%")).toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "Budget used" })).toHaveAttribute("aria-valuenow", "24")
    expect(screen.getByText(/of .*5,000.* budget/)).toBeInTheDocument()
  })

  it("never draws the bar past full and says when outbound is paused", () => {
    render(<BudgetMeter status={status({ spend: 9000, percent_used: 180, outbound_paused: true })} thresholds={[100]} />)
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")
    expect(screen.getByText("Outbound calls paused")).toBeInTheDocument()
    expect(screen.getByText("180%")).toBeInTheDocument()
  })

  it("warns when the month is on track to pass the budget", () => {
    render(<BudgetMeter status={status({ forecast: 7000 })} thresholds={[50]} />)
    expect(screen.getByText("On track to pass the budget")).toBeInTheDocument()
  })

  it("without a budget shows spend only, with no bar", () => {
    render(<BudgetMeter status={status({ budget: null, percent_used: null })} thresholds={[50]} />)
    expect(screen.getByText("No monthly budget set")).toBeInTheDocument()
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument()
  })
})

describe("LimitsForm", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
    vi.mocked(costApi.apiUpdateCostControls).mockImplementation(async (data) => ({ ...controls, ...data }))
  })

  it("starts from the saved values", () => {
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit />)
    expect(screen.getByLabelText(/Budget/)).toHaveValue("5000")
    expect(screen.getByLabelText("Email these people")).toHaveValue("boss@example.com")
    expect(screen.getByRole("button", { name: "50%" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: "25%" })).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByText(/12 placed today/)).toBeInTheDocument()
  })

  it("saves everything in one request, blanks as no-limit and levels in order", async () => {
    const user = userEvent.setup()
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit />)

    await user.click(screen.getByRole("button", { name: "25%" }))
    await user.click(screen.getByRole("button", { name: "50%" })) // turn off
    await user.clear(screen.getByLabelText(/Budget/))
    await user.type(screen.getByLabelText(/Budget/), "8000")
    await user.type(screen.getByLabelText("Outbound calls per day"), "300")
    await user.click(screen.getByRole("switch", { name: "Pause outbound calls at budget" }))
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    await waitFor(() => expect(costApi.apiUpdateCostControls).toHaveBeenCalledTimes(1))
    expect(vi.mocked(costApi.apiUpdateCostControls).mock.calls[0][0]).toEqual({
      monthly_budget: 8000,
      alert_thresholds: [25, 80, 100],
      alert_emails: ["boss@example.com"],
      pause_outbound_at_budget: true,
      daily_outbound_call_cap: 300,
      max_concurrent_outbound: null,
    })
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Cost controls saved"))
  })

  it("clearing the budget sends null so the limit is removed", async () => {
    const user = userEvent.setup()
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit />)
    await user.clear(screen.getByLabelText(/Budget/))
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => expect(costApi.apiUpdateCostControls).toHaveBeenCalled())
    expect(vi.mocked(costApi.apiUpdateCostControls).mock.calls[0][0].monthly_budget).toBeNull()
  })

  it("blocks saving bad numbers and bad emails, and says why", async () => {
    const user = userEvent.setup()
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit />)
    const save = screen.getByRole("button", { name: "Save changes" })

    await user.clear(screen.getByLabelText(/Budget/))
    await user.type(screen.getByLabelText(/Budget/), "-5")
    expect(save).toBeDisabled()
    expect(screen.getByText("Enter 0 or more, or leave blank for no limit.")).toBeInTheDocument()
    await user.clear(screen.getByLabelText(/Budget/))
    expect(save).toBeEnabled()

    await user.type(screen.getByLabelText("Outbound calls per day"), "0")
    expect(save).toBeDisabled()
    await user.clear(screen.getByLabelText("Outbound calls per day"))
    await user.type(screen.getByLabelText("Outbound calls per day"), "2.5")
    expect(save).toBeDisabled()
    await user.clear(screen.getByLabelText("Outbound calls per day"))
    expect(save).toBeEnabled()

    await user.clear(screen.getByLabelText("Email these people"))
    await user.type(screen.getByLabelText("Email these people"), "not-an-email")
    expect(save).toBeDisabled()
    expect(screen.getByText("One of these isn't a valid email.")).toBeInTheDocument()
    expect(costApi.apiUpdateCostControls).not.toHaveBeenCalled()
  })

  it("explains that pausing needs a budget", async () => {
    const user = userEvent.setup()
    renderWithQuery(<LimitsForm initial={{ ...controls, monthly_budget: null }} status={status()} canEdit />)
    await user.click(screen.getByRole("switch", { name: "Pause outbound calls at budget" }))
    expect(screen.getByText("Set a monthly budget for this to take effect.")).toBeInTheDocument()
  })

  it("reports a failed save and keeps what was typed", async () => {
    vi.mocked(costApi.apiUpdateCostControls).mockRejectedValue(new Error("nope"))
    const user = userEvent.setup()
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit />)
    await user.type(screen.getByLabelText("Outbound calls per day"), "40")
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(screen.getByLabelText("Outbound calls per day")).toHaveValue("40")
  })

  it("is read-only without billing access", () => {
    renderWithQuery(<LimitsForm initial={controls} status={status()} canEdit={false} />)
    expect(screen.getByLabelText(/Budget/)).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument()
    expect(screen.getByText(/Only people who can manage billing/)).toBeInTheDocument()
  })
})

describe("BudgetBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage.clear()
    signIn("OWNER")
  })

  it("stays quiet under 80%", async () => {
    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ percent_used: 79, level: 50 }))
    renderWithQuery(<BudgetBanner />)
    await waitFor(() => expect(costApi.apiGetCostStatus).toHaveBeenCalled())
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("warns at 80% and links to the settings", async () => {
    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ spend: 4100, percent_used: 82, level: 80 }))
    renderWithQuery(<BudgetBanner />)
    expect(await screen.findByText("82% of your monthly budget is used")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Review costs and limits" })).toHaveAttribute("href", "/settings/costs")
  })

  it("says clearly when outbound calls are paused, and inbound still works", async () => {
    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ spend: 5200, percent_used: 104, level: 100, outbound_paused: true }))
    renderWithQuery(<BudgetBanner />)
    expect(await screen.findByText("Outbound calls are paused.")).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Inbound calls still work")
  })

  it("can be dismissed, and comes back when it gets worse", async () => {
    const user = userEvent.setup()
    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ percent_used: 85, level: 80 }))
    const { unmount } = renderWithQuery(<BudgetBanner />)
    await user.click(await screen.findByRole("button", { name: "Dismiss" }))
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    unmount()

    renderWithQuery(<BudgetBanner />) // same level, same session: still hidden
    await waitFor(() => expect(costApi.apiGetCostStatus).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    unmount()

    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ percent_used: 101, level: 100, outbound_paused: true }))
    renderWithQuery(<BudgetBanner />)
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })

  it("shows nothing without a budget or without access", async () => {
    vi.mocked(costApi.apiGetCostStatus).mockResolvedValue(status({ budget: null, percent_used: null }))
    renderWithQuery(<BudgetBanner />)
    await waitFor(() => expect(costApi.apiGetCostStatus).toHaveBeenCalled())
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("doesn't even ask the server for people without analytics access", () => {
    signIn("AGENT", [])
    renderWithQuery(<BudgetBanner />)
    expect(costApi.apiGetCostStatus).not.toHaveBeenCalled()
  })
})
