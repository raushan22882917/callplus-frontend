import type { AIAgentTool } from "@/lib/types/api"

/**
 * Tools an agent runs with before anyone has configured its tools (the backend's DEFAULT_AGENT_TOOLS).
 * Once any tool row exists, only the enabled rows count, so "no rows" must read as "defaults on",
 * not "everything off".
 */
export const DEFAULT_TOOLS = [
  "search_knowledge_base",
  "get_customer",
  "create_ticket",
  "add_customer_note",
  "remember_preference",
  "schedule_callback",
  "transfer_call",
] as const

export function toolIsOn(tools: AIAgentTool[], name: string): boolean {
  if (tools.length === 0) return (DEFAULT_TOOLS as readonly string[]).includes(name)
  return tools.find((t) => t.tool_name === name)?.enabled ?? false
}
