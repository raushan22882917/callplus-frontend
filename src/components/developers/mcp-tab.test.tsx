import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { MCP_STARTER_SCOPES, MCP_TOOLS, McpTab, mcpUrl } from "./mcp-tab"

vi.mock("@/lib/api/client", () => ({ API_BASE_URL: "https://api.example.com/api/v1" }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

// The scopes the backend accepts on API keys (apps/api/app/core/api_keys.py).
const KEY_SCOPES = new Set([
  "calls:read", "calls:write", "agents:read", "agents:write", "customers:read", "customers:write",
  "messages:write", "numbers:read", "numbers:write", "campaigns:read", "campaigns:write",
])

describe("MCP tool catalogue", () => {
  it("has unique tool names", () => {
    const names = MCP_TOOLS.map((t) => t.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it("only asks for scopes that API keys can actually carry", () => {
    for (const tool of MCP_TOOLS) expect(KEY_SCOPES, tool.name).toContain(tool.scope)
  })

  it("labels each tool consistently with its scope", () => {
    for (const tool of MCP_TOOLS) {
      if (tool.kind === "read") expect(tool.scope, tool.name).toMatch(/:read$/)
      else expect(tool.scope, tool.name).toMatch(/:write$/)
    }
    // anything that reaches a real customer must be marked as such
    const contacts = MCP_TOOLS.filter((t) => t.kind === "contacts").map((t) => t.name).sort()
    expect(contacts).toEqual(["create_customer_payment_link", "send_whatsapp_message", "trigger_call"])
  })

  it("starts new keys read-only", () => {
    expect(MCP_STARTER_SCOPES.length).toBeGreaterThan(0)
    for (const scope of MCP_STARTER_SCOPES) {
      expect(scope).toMatch(/:read$/)
      // and each starter scope is enough to run at least one read tool
      expect(MCP_TOOLS.some((t) => t.scope === scope && t.kind === "read")).toBe(true)
    }
  })
})

describe("mcpUrl", () => {
  it("lives at the API's origin, next to /api/v1", () => {
    expect(mcpUrl()).toBe("https://api.example.com/mcp/")
  })

  it("falls back to a placeholder if the API address is not a URL", async () => {
    vi.resetModules()
    vi.doMock("@/lib/api/client", () => ({ API_BASE_URL: "not a url" }))
    const fresh = await import("./mcp-tab")
    expect(fresh.mcpUrl()).toBe("https://YOUR-API-HOST/mcp/")
    vi.doUnmock("@/lib/api/client")
  })
})

describe("McpTab", () => {
  beforeEach(() => vi.clearAllMocks())

  it("shows the server URL and both ways to connect", () => {
    render(<McpTab onCreateKey={() => {}} />)
    expect(screen.getByText("https://api.example.com/mcp/")).toBeInTheDocument()
    expect(screen.getByText("Option 1: sign in (OAuth)")).toBeInTheDocument()
    expect(screen.getByText("Option 2: API key")).toBeInTheDocument()
  })

  it("lists every tool with what kind of action it is", () => {
    render(<McpTab onCreateKey={() => {}} />)
    expect(screen.getByText(`What an assistant can do (${MCP_TOOLS.length} tools)`)).toBeInTheDocument()
    for (const tool of MCP_TOOLS) expect(screen.getByText(tool.name)).toBeInTheDocument()

    const row = screen.getByText("trigger_call").closest("div.flex") as HTMLElement
    expect(within(row).getByText("Contacts a customer")).toBeInTheDocument()
    expect(within(row).getByText("calls:write")).toBeInTheDocument()
    expect(screen.getAllByText("Read only")).toHaveLength(MCP_TOOLS.filter((t) => t.kind === "read").length)
  })

  it("copies the URL to the clipboard", async () => {
    const user = userEvent.setup()
    render(<McpTab onCreateKey={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Copy URL/ }))
    expect(await navigator.clipboard.readText()).toBe("https://api.example.com/mcp/")
    expect(toast.success).toHaveBeenCalledWith("MCP URL copied")
  })

  it("copies a one-line Claude Code command that points at this server", async () => {
    const user = userEvent.setup()
    render(<McpTab onCreateKey={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Copy command/ }))
    const command = await navigator.clipboard.readText()
    expect(command).toBe('claude mcp add --transport http callcenter https://api.example.com/mcp/ --header "Authorization: Bearer ak_live_..."')
    expect(command).not.toContain("\n")
  })

  it("copies a JSON config with a placeholder key, never a real one", async () => {
    const user = userEvent.setup()
    render(<McpTab onCreateKey={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Copy JSON config/ }))
    const config = JSON.parse(await navigator.clipboard.readText())
    expect(config.mcpServers.callcenter.url).toBe("https://api.example.com/mcp/")
    expect(config.mcpServers.callcenter.headers.Authorization).toBe("Bearer ak_live_...")
  })

  it("hands off to key creation when asked", async () => {
    const onCreateKey = vi.fn()
    const user = userEvent.setup()
    render(<McpTab onCreateKey={onCreateKey} />)
    await user.click(screen.getByRole("button", { name: "Create a read-only key" }))
    expect(onCreateKey).toHaveBeenCalledTimes(1)
  })
})
