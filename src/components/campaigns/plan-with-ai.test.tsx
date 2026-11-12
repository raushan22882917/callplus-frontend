import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { PlanWithAi } from "./plan-with-ai"
import * as endpoints from "@/lib/api/endpoints"
import type { CampaignPlan } from "@/lib/types/api"

vi.mock("@/lib/api/endpoints", async (orig) => ({ ...(await orig<typeof import("@/lib/api/endpoints")>()), apiPlanCampaign: vi.fn(), apiCreateCampaignFromPlan: vi.fn() }))

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{ui}</QueryClientProvider>)
const plan: CampaignPlan = { name: "Friday check", goal: "Confirm Friday visits", questions: ["Can you come at 4 PM?"], audience: { type: "all", tags: [], numbers: [] }, scheduled_at: null }

describe("PlanWithAi", () => {
  beforeEach(() => vi.clearAllMocks())

  it("asks a follow-up first, then shows the plan and only creates it after approval", async () => {
    vi.mocked(endpoints.apiPlanCampaign)
      .mockResolvedValueOnce({ ready: false, reply: "Who should I call?", plan: null })
      .mockResolvedValueOnce({ ready: true, reply: "Here is the plan.", plan })
    vi.mocked(endpoints.apiCreateCampaignFromPlan).mockResolvedValue({ id: "c1", status: "running", scheduled_at: null } as never)
    wrap(<PlanWithAi open onOpenChange={() => {}} />)

    await userEvent.type(screen.getByLabelText("Your message"), "call my customers")
    await userEvent.click(screen.getByRole("button", { name: "Send" }))
    expect(await screen.findByText("Who should I call?")).toBeInTheDocument()
    expect(endpoints.apiCreateCampaignFromPlan).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText("Your message"), "everyone")
    await userEvent.click(screen.getByRole("button", { name: "Send" }))
    expect(await screen.findByText("Can you come at 4 PM?")).toBeInTheDocument()
    expect(vi.mocked(endpoints.apiPlanCampaign).mock.calls[1][0]).toEqual([
      { role: "user", content: "call my customers" },
      { role: "assistant", content: "Who should I call?" },
      { role: "user", content: "everyone" },
    ])

    await userEvent.click(screen.getByRole("button", { name: "Approve and start calling" }))
    await waitFor(() => expect(endpoints.apiCreateCampaignFromPlan).toHaveBeenCalled())
    expect(vi.mocked(endpoints.apiCreateCampaignFromPlan).mock.calls[0][0]).toEqual(plan)
  })
})
