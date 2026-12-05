import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { MCP_STARTER_SCOPES, MCP_TOOLS, McpTab, mcpUrl, toolRows } from "./mcp-tab"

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
    expect(contacts).toEqual(["create_customer_payment_link", "send_email", "send_whatsapp_message", "trigger_call"])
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

describe("toolRows", () => {
  it("uses the built-in list until the server answers", () => {
    expect(toolRows(undefined)).toBe(MCP_TOOLS)
    expect(toolRows([])).toBe(MCP_TOOLS)
  })

  it("prefers what the server says it offers", () => {
    const rows = toolRows([
      { name: "trigger_call", description: "Place a call", scope: "calls:write", kind: "contacts", cost: "From Rs 3.25 a minute", input_schema: {} },
      { name: "brand_new_tool", description: "Does a new thing.\nMore detail", scope: "calls:read", kind: "read", cost: null, input_schema: {} },
    ])
    expect(rows.map((r) => r.name)).toEqual(["trigger_call", "brand_new_tool"])
    expect(rows[0].what).toBe("Place an outbound AI phone call")
    expect(rows[1].what).toBe("Does a new thing.")
  })
})

describe("McpTab", () => {
  beforeEach(() => vi.clearAllMocks())

  it("shows the server URL and both ways to connect", () => {
    render(<McpTab onCreateKey={() => {}} />)
    expect(screen.getByText("https://api.example.com/mcp/")).toBeInTheDocument()
    expect(screen.getByText("Sign in (OAuth)")).toBeInTheDocument()
    expect(screen.getByText("API key")).toBeInTheDocument()
  })

  it("lists every tool with what kind of action it is and what it costs", () => {
    render(<McpTab onCreateKey={() => {}} />)
    expect(screen.getByText(`What an agent can do (${MCP_TOOLS.length} tools)`)).toBeInTheDocument()
    for (const tool of MCP_TOOLS) expect(screen.getByText(tool.name)).toBeInTheDocument()

    const row = screen.getByText("trigger_call").closest("div.flex") as HTMLElement
    expect(within(row).getByText("Contacts a customer")).toBeInTheDocument()
    expect(within(row).getByText("calls:write")).toBeInTheDocument()
    expect(within(row).getByText("From Rs 3.25 a minute")).toBeInTheDocument()
    expect(screen.getAllByText("Read only")).toHaveLength(MCP_TOOLS.filter((t) => t.kind === "read").length)
  })

  it("copies the URL to the clipboard", async () => {
    const user = userEvent.setup()
    render(<McpTab onCreateKey={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Copy URL/ }))
    expect(await navigator.clipboard.readText()).toBe("https://api.example.com/mcp/")
    expect(toast.success).toHaveBeenCalledWith("MCP URL copied")
  })

  it("has setup for every client, each pointing at this server", async () => {
    const user = userEvent.setup()
    render(<McpTab onCreateKey={() => {}} />)
    for (const label of ["Claude Desktop", "Claude Code", "Cursor", "ChatGPT", "Your own agent"]) {
      expect(screen.getByRole("tab", { name: label })).toBeInTheDocument()
    }

    await user.click(screen.getByRole("tab", { name: "Claude Code" }))
    await user.click(screen.getByRole("button", { name: /Copy command/ }))
    const command = await navigator.clipboard.readText()
    expect(command).toBe('claude mcp add --transport http callplus https://api.example.com/mcp/ --header "Authorization: Bearer ak_test_..."')

    await user.click(screen.getByRole("tab", { name: "Cursor" }))
    await user.click(screen.getByRole("button", { name: /Copy config/ }))
    const cursor = JSON.parse(await navigator.clipboard.readText())
    expect(cursor.mcpServers.callplus).toEqual({ url: "https://api.example.com/mcp/", headers: { Authorization: "Bearer ak_test_..." } })

    await user.click(screen.getByRole("tab", { name: "Claude Desktop" }))
    await user.click(screen.getByRole("button", { name: /Copy config/ }))
    const desktop = JSON.parse(await navigator.clipboard.readText())
    expect(desktop.mcpServers.callplus.args).toContain("https://api.example.com/mcp/")

    await user.click(screen.getByRole("tab", { name: "Your own agent" }))
    await user.click(screen.getByRole("button", { name: /Copy code/ }))
    const code = await navigator.clipboard.readText()
    expect(code).toContain('"url": "https://api.example.com/mcp/"')
    expect(code).toContain('"mcp_server_name": "callplus"')

    await user.click(screen.getByRole("tab", { name: "ChatGPT" }))
    expect(screen.getByText(/Developer mode/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^Copy (config|command|code)/ })).not.toBeInTheDocument()
  })

  it("hands off to key creation when asked, and shows the key list it is given", async () => {
    const onCreateKey = vi.fn()
    const user = userEvent.setup()
    render(<McpTab onCreateKey={onCreateKey} keys={<p>key list here</p>} />)
    await user.click(screen.getByRole("button", { name: "Create a read-only key" }))
    expect(onCreateKey).toHaveBeenCalledTimes(1)
    expect(screen.getByText("key list here")).toBeInTheDocument()
  })
})
