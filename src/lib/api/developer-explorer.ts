import { apiClient } from "@/lib/api/client"
import type { OpenApiSpec } from "@/lib/openapi-explorer"

/** One tool on the workspace's MCP server, as GET /developer/mcp-tools lists it. */
export interface McpToolInfo {
  name: string
  description: string
  /** API-key scope the tool needs, e.g. "calls:read". */
  scope: string | null
  kind: "read" | "write" | "contacts"
  /** Wallet price with a live key, e.g. "Rs 1.50 a message"; null when free. */
  cost: string | null
  input_schema: Record<string, unknown>
}

/** The OpenAPI schema cut down to what a workspace API key can call. */
export async function apiGetPublicOpenApi(): Promise<OpenApiSpec> {
  const res = await apiClient.get<OpenApiSpec>("/developer/openapi")
  return res.data
}

export async function apiListMcpTools(): Promise<McpToolInfo[]> {
  const res = await apiClient.get<{ tools: McpToolInfo[] }>("/developer/mcp-tools")
  return res.data.tools
}
