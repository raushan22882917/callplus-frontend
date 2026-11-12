"use client"

import { Copy, KeyRound, Plug, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { API_BASE_URL } from "@/lib/api/client"

type ToolKind = "read" | "write" | "contacts"

interface McpTool {
  name: string
  scope: string
  kind: ToolKind
  what: string
}

/** Mirrors apps/api/app/mcp (server.py + extended.py) and docs/MCP.md in the backend. */
export const MCP_TOOLS: McpTool[] = [
  { name: "list_calls", scope: "calls:read", kind: "read", what: "Recent calls, filtered by status, direction or text" },
  { name: "get_call", scope: "calls:read", kind: "read", what: "One call: summary, sentiment, outcome, recording" },
  { name: "get_call_transcript", scope: "calls:read", kind: "read", what: "Turn-by-turn transcript of a call" },
  { name: "get_call_stats", scope: "calls:read", kind: "read", what: "Volume, duration and sentiment for the last N days" },
  { name: "get_csat_summary", scope: "calls:read", kind: "read", what: "Customer-satisfaction score and ratings" },
  { name: "search_customers", scope: "customers:read", kind: "read", what: "Find customers by name, email or phone" },
  { name: "get_customer", scope: "customers:read", kind: "read", what: "Look up a customer by phone number" },
  { name: "list_tickets", scope: "customers:read", kind: "read", what: "Support tickets by status" },
  { name: "list_recent_tickets", scope: "customers:read", kind: "read", what: "A customer's latest tickets" },
  { name: "check_availability", scope: "customers:read", kind: "read", what: "Free appointment slots for a service" },
  { name: "list_ai_agents", scope: "agents:read", kind: "read", what: "Your AI agents, languages and voices" },
  { name: "search_knowledge_base", scope: "agents:read", kind: "read", what: "Search FAQs, policies and product docs" },
  { name: "list_phone_numbers", scope: "numbers:read", kind: "read", what: "Phone numbers and which agent answers each" },
  { name: "list_campaigns", scope: "campaigns:read", kind: "read", what: "Outbound campaigns and their status" },
  { name: "create_customer", scope: "customers:write", kind: "write", what: "Add a customer" },
  { name: "create_ticket", scope: "customers:write", kind: "write", what: "Open a support ticket" },
  { name: "update_ticket_status", scope: "customers:write", kind: "write", what: "Resolve, close or reopen a ticket" },
  { name: "add_customer_note", scope: "customers:write", kind: "write", what: "Add a note to a customer's timeline" },
  { name: "schedule_callback", scope: "customers:write", kind: "write", what: "Flag a callback for your team" },
  { name: "book_appointment", scope: "customers:write", kind: "write", what: "Book an appointment" },
  { name: "trigger_call", scope: "calls:write", kind: "contacts", what: "Place an outbound AI phone call" },
  { name: "send_whatsapp_message", scope: "messages:write", kind: "contacts", what: "Send a WhatsApp message to a customer" },
  { name: "create_customer_payment_link", scope: "messages:write", kind: "contacts", what: "Create a payment link for a customer" },
]

/** A safe starting point: everything read-only, plus nothing that reaches a customer. */
export const MCP_STARTER_SCOPES = ["calls:read", "customers:read", "agents:read", "numbers:read", "campaigns:read"] as const

const KIND_LABEL: Record<ToolKind, { text: string; variant: "secondary" | "warning" | "destructive" }> = {
  read: { text: "Read only", variant: "secondary" },
  write: { text: "Changes data", variant: "warning" },
  contacts: { text: "Contacts a customer", variant: "destructive" },
}

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text)
  toast.success(`${label} copied`)
}

/** The MCP endpoint lives at the API's origin, next to /api/v1. */
export function mcpUrl(): string {
  try {
    return `${new URL(API_BASE_URL).origin}/mcp/`
  } catch {
    return "https://YOUR-API-HOST/mcp/"
  }
}

export function McpTab({ onCreateKey }: { onCreateKey: () => void }) {
  const url = mcpUrl()
  const claudeCode = `claude mcp add --transport http callcenter ${url} \\\n  --header "Authorization: Bearer ak_live_..."`
  const json = JSON.stringify({ mcpServers: { callcenter: { url, headers: { Authorization: "Bearer ak_live_..." } } } }, null, 2)

  return (
    <div className="space-y-4">
      <Card className="space-y-3 border border-border p-5">
        <div className="flex items-start gap-3">
          <Plug className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold text-stone-900">Connect any AI assistant to your call center</h2>
            <p className="text-xs text-stone-500">
              Your account runs an MCP server. Once connected, an AI such as Claude can look up customers, read call transcripts, open tickets, book
              appointments and place calls, using only the access you grant.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-md bg-stone-100 px-3 py-2 font-mono text-xs">{url}</code>
          <Button variant="outline" size="sm" className="text-xs" onClick={() => copy(url, "MCP URL")}>
            <Copy className="mr-1.5 h-3 w-3" /> Copy URL
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-2 border border-border p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-stone-900">Option 1: sign in (OAuth)</h3>
          </div>
          <p className="text-xs text-stone-500">For assistants that ask for a server URL and handle sign-in themselves.</p>
          <ol className="list-decimal space-y-1 pl-4 text-xs text-stone-600">
            <li>Add the URL above as a custom connector / remote MCP server.</li>
            <li>Your assistant opens a sign-in page on your platform. Sign in as a user who can manage MCP access.</li>
            <li>Choose which access to grant, then approve. You can revoke it any time by removing the connector.</li>
          </ol>
          <p className="text-[11px] text-stone-500">Access tokens expire after 1 hour and renew automatically.</p>
        </Card>

        <Card className="space-y-2 border border-border p-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-stone-500" />
            <h3 className="text-sm font-semibold text-stone-900">Option 2: API key</h3>
          </div>
          <p className="text-xs text-stone-500">For developer tools and scripts. The key&apos;s scopes decide which tools work.</p>
          <Button size="sm" className="text-xs" onClick={onCreateKey}>
            Create a read-only key
          </Button>
          <pre className="overflow-x-auto rounded-md bg-[#08080a] p-3 text-[11px] leading-relaxed text-zinc-100">{claudeCode}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="text-xs" onClick={() => copy(claudeCode.replace("\\\n  ", ""), "Command")}>
              <Copy className="mr-1.5 h-3 w-3" /> Copy command
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => copy(json, "Config")}>
              <Copy className="mr-1.5 h-3 w-3" /> Copy JSON config
            </Button>
          </div>
        </Card>
      </div>

      <Card className="border border-border">
        <div className="border-b border-stone-100 p-4">
          <h3 className="text-sm font-semibold text-stone-900">What an assistant can do ({MCP_TOOLS.length} tools)</h3>
          <p className="text-xs text-stone-500">
            Assistants are told which tools only read, which change data and which contact a customer, so they can ask you before the last two.
          </p>
        </div>
        <div className="divide-y divide-stone-100">
          {MCP_TOOLS.map((t) => (
            <div key={t.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
              <div className="min-w-0">
                <code className="font-mono font-medium text-stone-900">{t.name}</code>
                <span className="ml-2 text-stone-500">{t.what}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={KIND_LABEL[t.kind].variant}>{KIND_LABEL[t.kind].text}</Badge>
                <code className="font-mono text-[11px] text-stone-500">{t.scope}</code>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
