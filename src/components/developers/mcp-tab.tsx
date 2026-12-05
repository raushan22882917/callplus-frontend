"use client"

import { useState, type ReactNode } from "react"
import { Copy, FlaskConical, KeyRound, Plug, ShieldCheck, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { API_BASE_URL } from "@/lib/api/client"
import type { McpToolInfo } from "@/lib/api/developer-explorer"
import { mcpClientGuides, type McpClientId } from "./mcp-clients"

type ToolKind = McpToolInfo["kind"]

interface McpTool {
  name: string
  scope: string
  kind: ToolKind
  what: string
  cost?: string | null
}

/**
 * Shown until GET /developer/mcp-tools answers, and if it fails. Mirrors
 * apps/api/app/mcp (server.py, extended.py, leads_email.py, catalogue.py).
 */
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
  { name: "list_leads", scope: "customers:read", kind: "read", what: "CRM leads by stage or search" },
  { name: "check_availability", scope: "customers:read", kind: "read", what: "Free appointment slots for a service" },
  { name: "list_ai_agents", scope: "agents:read", kind: "read", what: "Your AI agents, languages and voices" },
  { name: "search_knowledge_base", scope: "agents:read", kind: "read", what: "Search FAQs, policies and product docs" },
  { name: "list_phone_numbers", scope: "numbers:read", kind: "read", what: "Phone numbers and which agent answers each" },
  { name: "list_campaigns", scope: "campaigns:read", kind: "read", what: "Outbound campaigns and their status" },
  { name: "create_customer", scope: "customers:write", kind: "write", what: "Add a customer" },
  { name: "create_lead", scope: "customers:write", kind: "write", what: "Add a CRM lead, or note interest on an existing one" },
  { name: "create_ticket", scope: "customers:write", kind: "write", what: "Open a support ticket" },
  { name: "update_ticket_status", scope: "customers:write", kind: "write", what: "Resolve, close or reopen a ticket" },
  { name: "add_customer_note", scope: "customers:write", kind: "write", what: "Add a note to a customer's timeline" },
  { name: "schedule_callback", scope: "customers:write", kind: "write", what: "Flag a callback for your team" },
  { name: "book_appointment", scope: "customers:write", kind: "write", what: "Book an appointment" },
  { name: "trigger_call", scope: "calls:write", kind: "contacts", what: "Place an outbound AI phone call", cost: "From Rs 3.25 a minute" },
  { name: "send_whatsapp_message", scope: "messages:write", kind: "contacts", what: "Send a WhatsApp message to a customer", cost: "Rs 1.50 a message" },
  { name: "send_email", scope: "messages:write", kind: "contacts", what: "Send an email from your connected mailbox", cost: "Rs 0.20 an email" },
  { name: "create_customer_payment_link", scope: "messages:write", kind: "contacts", what: "Create a Razorpay payment link for a customer" },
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

/** Server tools (GET /developer/mcp-tools) when loaded, the built-in list otherwise. */
export function toolRows(serverTools: McpToolInfo[] | undefined): McpTool[] {
  if (!serverTools?.length) return MCP_TOOLS
  const fallback = new Map(MCP_TOOLS.map((t) => [t.name, t]))
  return serverTools.map((t) => ({
    name: t.name,
    scope: t.scope ?? fallback.get(t.name)?.scope ?? "",
    kind: t.kind,
    what: fallback.get(t.name)?.what ?? t.description.split("\n")[0],
    cost: t.cost,
  }))
}

export function McpTab({
  onCreateKey,
  tools,
  keys,
}: {
  onCreateKey: () => void
  /** From GET /developer/mcp-tools; the built-in list is shown until it loads. */
  tools?: McpToolInfo[]
  /** The workspace's API keys, with revoke, so they can be managed from here. */
  keys?: ReactNode
}) {
  const url = mcpUrl()
  const guides = mcpClientGuides(url)
  const [client, setClient] = useState<McpClientId>("claude-desktop")
  const guide = guides.find((g) => g.id === client) ?? guides[0]
  const rows = toolRows(tools)

  return (
    <div className="space-y-4">
      <Card className="space-y-3 border border-border p-5">
        <div className="flex items-start gap-3">
          <Plug className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold text-stone-900">Connect your own AI agent to CallPlus</h2>
            <p className="text-xs text-stone-500">
              Your workspace runs an MCP server. Connect Claude, ChatGPT, Cursor or your own agent and it can look up customers, read call transcripts,
              manage leads and tickets, and place calls or send WhatsApp and email, using only the access you grant.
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
            <h3 className="text-sm font-semibold text-stone-900">Sign in (OAuth)</h3>
          </div>
          <p className="text-xs text-stone-500">For Claude and ChatGPT connectors: paste the URL, sign in to CallPlus and choose what to allow.</p>
          <p className="text-[11px] text-stone-500">Access tokens last 1 hour and renew on their own. Remove the connector to revoke access.</p>
        </Card>
        <Card className="space-y-2 border border-border p-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-stone-500" />
            <h3 className="text-sm font-semibold text-stone-900">API key</h3>
          </div>
          <p className="text-xs text-stone-500">
            For Claude Code, Cursor and scripts. The key&apos;s scopes decide which tools work, and it is shown only once, so copy it straight away.
          </p>
          <p className="flex items-start gap-1.5 text-[11px] text-sky-800">
            <FlaskConical className="mt-0.5 h-3 w-3 shrink-0" />
            Start with a <b>test</b> key: the agent reads your real data, but calls, WhatsApp and email are dry runs and nothing is charged.
          </p>
          <Button size="sm" className="text-xs" onClick={onCreateKey}>
            Create a read-only key
          </Button>
        </Card>
      </div>

      <Card className="border border-border">
        <div className="flex flex-wrap gap-1 border-b border-stone-100 p-2" role="tablist" aria-label="AI client">
          {guides.map((g) => (
            <Button key={g.id} role="tab" aria-selected={client === g.id} size="sm" variant={client === g.id ? "default" : "ghost"} className="h-7 text-xs" onClick={() => setClient(g.id)}>
              {g.label}
            </Button>
          ))}
        </div>
        <div className="space-y-3 p-5">
          <ol className="list-decimal space-y-1 pl-4 text-xs text-stone-600">
            {guide.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {guide.snippet && (
            <>
              {guide.snippet.file && <p className="font-mono text-[11px] text-stone-500">{guide.snippet.file}</p>}
              <pre className="overflow-x-auto rounded-md bg-[#08080a] p-3 text-[11px] leading-relaxed text-zinc-100">{guide.snippet.code}</pre>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => copy(guide.snippet!.code.replace(/ \\\n\s+/g, " "), `${guide.label} setup`)}>
                <Copy className="mr-1.5 h-3 w-3" /> Copy {guide.snippet.lang === "bash" ? "command" : guide.snippet.lang === "json" ? "config" : "code"}
              </Button>
              <p className="text-[11px] text-stone-500">Replace ak_test_... with your key.</p>
            </>
          )}
        </div>
      </Card>

      {keys}

      <Card className="border border-border">
        <div className="border-b border-stone-100 p-4">
          <h3 className="text-sm font-semibold text-stone-900">What an agent can do ({rows.length} tools)</h3>
          <p className="text-xs text-stone-500">
            Agents are told which tools only read, which change data and which contact a customer, so they can ask you before the last two.
          </p>
        </div>
        <div className="divide-y divide-stone-100">
          {rows.map((t) => (
            <div key={t.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
              <div className="min-w-0">
                <code className="font-mono font-medium text-stone-900">{t.name}</code>
                <span className="ml-2 text-stone-500">{t.what}</span>
              </div>
              <div className="flex items-center gap-2">
                {t.cost && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-700" title="Charged to your wallet with a live key; free dry run with a test key">
                    <Wallet className="h-3 w-3" />
                    {t.cost}
                  </span>
                )}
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
