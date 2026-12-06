import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AgentKnowledgeTab } from "./agent-knowledge-tab"
import type { AIAgentTool } from "@/lib/types/api"

vi.mock("@/components/channels/widget-library", () => ({ WidgetLibrary: () => <div>library</div> }))
vi.mock("@/lib/stores/auth-store", () => ({
  useAuthStore: (select: (s: { hasPermission: () => boolean }) => unknown) => select({ hasPermission: () => true }),
}))

const row = (enabled: boolean): AIAgentTool => ({ id: "1", tool_name: "search_knowledge_base", enabled, configuration: {} })

describe("AgentKnowledgeTab", () => {
  it("shows the knowledge base on for an agent that has never had its tools set", () => {
    render(<AgentKnowledgeTab tools={[]} toolsLoaded saving={false} onToggle={() => {}} />)
    expect(screen.getByText("On for this agent")).toBeInTheDocument()
    expect(screen.getByRole("switch", { name: "Answer from the knowledge base" })).toBeChecked()
    expect(screen.getByText("library")).toBeInTheDocument()
  })

  it("warns that the documents are unused when it is switched off, and turns it on", async () => {
    const onToggle = vi.fn()
    render(<AgentKnowledgeTab tools={[row(false)]} toolsLoaded saving={false} onToggle={onToggle} />)
    expect(screen.getByRole("status")).toHaveTextContent("will not read the documents")
    await userEvent.click(screen.getByRole("switch", { name: "Answer from the knowledge base" }))
    expect(onToggle).toHaveBeenCalledWith(true)
  })

  it("keeps the switch disabled until the tools have loaded", () => {
    render(<AgentKnowledgeTab tools={[]} toolsLoaded={false} saving={false} onToggle={() => {}} />)
    expect(screen.getByRole("switch", { name: "Answer from the knowledge base" })).toBeDisabled()
  })
})
