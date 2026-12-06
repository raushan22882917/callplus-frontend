import { describe, expect, it } from "vitest"
import { toolIsOn } from "./agent-tools"
import type { AIAgentTool } from "@/lib/types/api"

const row = (tool_name: string, enabled: boolean): AIAgentTool => ({ id: tool_name, tool_name, enabled, configuration: {} })

describe("toolIsOn", () => {
  it("reads an agent with no tool rows as running on the defaults", () => {
    expect(toolIsOn([], "search_knowledge_base")).toBe(true)
    expect(toolIsOn([], "create_payment_link")).toBe(false)
  })

  it("trusts the rows once there are any", () => {
    const tools = [row("search_knowledge_base", false), row("create_ticket", true)]
    expect(toolIsOn(tools, "search_knowledge_base")).toBe(false)
    expect(toolIsOn(tools, "create_ticket")).toBe(true)
    expect(toolIsOn(tools, "transfer_call")).toBe(false)
  })
})
