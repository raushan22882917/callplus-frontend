import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import * as knowledge from "@/lib/api/knowledge"
import { renderWithQuery, signIn } from "@/test/utils"
import { QuickStart } from "./quick-start"

vi.mock("@/lib/api/endpoints")
vi.mock("@/lib/api/knowledge")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

/* eslint-disable @typescript-eslint/no-explicit-any */
async function pickDentalAndFill() {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText("Search business types"), "dental")
  await user.click(await screen.findByRole("button", { name: /dental/i }))
  const facts = screen.getByLabelText(/What should the AI know/i)
  await user.clear(facts)
  await user.type(facts, "Open 9 to 6")
  return user
}

describe("QuickStart", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    signIn("OWNER", ["agents.manage" as any])
    vi.mocked(endpoints.apiGetAIAgents).mockResolvedValue([])
    vi.mocked(endpoints.apiUpdateTenantMe).mockResolvedValue({} as any)
    vi.mocked(endpoints.apiCreateAIAgent).mockResolvedValue({ id: "agent-1", name: "x" } as any)
    vi.mocked(knowledge.apiCreateKnowledgeDocument).mockResolvedValue({} as any)
  })

  it("creates the profile, a draft agent and the knowledge, then points to the test", async () => {
    renderWithQuery(<QuickStart />)
    const user = await pickDentalAndFill()
    await user.click(screen.getByRole("button", { name: "Create my AI agent" }))

    await screen.findByTestId("quick-start-done")
    expect(endpoints.apiUpdateTenantMe).toHaveBeenCalledWith(expect.objectContaining({ name: "Demo Salon" }))
    expect(vi.mocked(endpoints.apiCreateAIAgent).mock.calls[0][0]).toMatchObject({ status: "draft" })
    expect(vi.mocked(knowledge.apiCreateKnowledgeDocument).mock.calls[0][1]).toContain("Open 9 to 6")
    expect(screen.getByRole("link", { name: "Test the agent" })).toHaveAttribute("href", "/agents/agent-1?tab=test")
  })

  it("after a failure, trying again only repeats the steps that did not finish", async () => {
    vi.mocked(knowledge.apiCreateKnowledgeDocument).mockRejectedValueOnce(new Error("boom"))
    renderWithQuery(<QuickStart />)
    const user = await pickDentalAndFill()
    await user.click(screen.getByRole("button", { name: "Create my AI agent" }))
    await user.click(await screen.findByRole("button", { name: "Finish setting up" }))

    await screen.findByTestId("quick-start-done")
    expect(endpoints.apiUpdateTenantMe).toHaveBeenCalledTimes(1)
    expect(endpoints.apiCreateAIAgent).toHaveBeenCalledTimes(1)
    expect(knowledge.apiCreateKnowledgeDocument).toHaveBeenCalledTimes(2)
  })

  it("is hidden once the workspace has an agent, and for people who cannot manage agents", async () => {
    vi.mocked(endpoints.apiGetAIAgents).mockResolvedValue([{ id: "a", name: "Riya" }] as any)
    const { container } = renderWithQuery(<QuickStart />)
    await waitFor(() => expect(endpoints.apiGetAIAgents).toHaveBeenCalled())
    await waitFor(() => expect(container).toBeEmptyDOMElement())

    signIn("VIEWER", [])
    const second = renderWithQuery(<QuickStart />)
    expect(second.container).toBeEmptyDOMElement()
  })
})
