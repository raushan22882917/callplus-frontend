"use client"

import Link from "next/link"
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query"
import { AlertCircle, CheckCircle2, Circle, Clock, Lock, RefreshCw } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiGetAIAgents, apiGetCalls, apiGetPhoneNumbers, apiGetTenantMe, apiGetUsers, apiGetWhatsAppAccounts } from "@/lib/api/endpoints"
import { apiGetConnectionHealth } from "@/lib/api/connection-health"
import { apiListKnowledgeDocuments } from "@/lib/api/knowledge"
import { apiGetMailbox } from "@/lib/api/mailbox"
import { apiGetMyPacks } from "@/lib/api/packs"
import { apiGetPostCallSettings } from "@/lib/api/post-call"
import { apiGetWallet } from "@/lib/api/wallet"
import { apiListTemplates } from "@/lib/api/whatsapp-templates"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import {
  agentStatus,
  billingStatus,
  businessStatus,
  emailStatus,
  followUpStatus,
  knowledgeStatus,
  phoneStatus,
  teamStatus,
  templatesStatus,
  testCallStatus,
  whatsappStatus,
  type StepState,
  type StepStatus,
} from "./setup-steps"

type Shown = StepStatus | { state: "loading" | "error" | "locked"; detail: string }

interface Step {
  id: string
  title: string
  why: string
  href: string
  action: string
  optional?: boolean
  status: Shown
}

const ICON: Record<Shown["state"], { icon: typeof Circle; tone: string; label: string }> = {
  done: { icon: CheckCircle2, tone: "text-emerald-600", label: "Done" },
  todo: { icon: Circle, tone: "text-stone-400", label: "To do" },
  waiting: { icon: Clock, tone: "text-amber-600", label: "Waiting" },
  failed: { icon: AlertCircle, tone: "text-red-600", label: "Not working" },
  loading: { icon: Circle, tone: "text-stone-300 animate-pulse", label: "Checking" },
  error: { icon: AlertCircle, tone: "text-stone-400", label: "Couldn't check" },
  locked: { icon: Lock, tone: "text-stone-300", label: "Ask an owner" },
}

/** Turns a query into what the row shows, so one failing check never hides the others. */
function read<T>(allowed: boolean, q: UseQueryResult<T>, toStatus: (data: T) => StepStatus): Shown {
  if (!allowed) return { state: "locked", detail: "Your role can't see this. An owner or admin can finish it." }
  if (q.isLoading) return { state: "loading", detail: "Checking…" }
  if (q.isError) return { state: "error", detail: getApiErrorMessage(q.error, "Couldn't check this right now.") }
  return q.data === undefined ? { state: "loading", detail: "Checking…" } : toStatus(q.data)
}

export function SetupChecklist() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const tid = currentTenant?.id
  const can = {
    agents: hasPermission("agents.read"),
    conv: hasPermission("conversations.read"),
    email: hasPermission("campaigns.read"),
    settings: hasPermission("settings.manage"),
    users: hasPermission("users.read"),
    billing: hasPermission("billing.manage"),
    calls: hasPermission("calls.read"),
  }
  const opts = { enabled: !!tid, retry: 1, staleTime: 30_000 }
  // Same keys as the pages these link to, so going there and back shows fresh data.
  const tenant = useQuery({ queryKey: ["tenant-me", tid], queryFn: apiGetTenantMe, ...opts })
  const numbers = useQuery({ queryKey: ["phone-numbers", tid], queryFn: apiGetPhoneNumbers, ...opts, enabled: !!tid && can.agents })
  const agents = useQuery({ queryKey: ["ai-agents", tid], queryFn: apiGetAIAgents, ...opts, enabled: !!tid && can.agents })
  const docs = useQuery({ queryKey: ["knowledge-documents", tid], queryFn: apiListKnowledgeDocuments, ...opts, enabled: !!tid && can.agents })
  const wa = useQuery({ queryKey: ["whatsapp-accounts", tid], queryFn: apiGetWhatsAppAccounts, ...opts, enabled: !!tid && can.conv })
  const health = useQuery({
    queryKey: ["connection-health", tid],
    queryFn: () => apiGetConnectionHealth(),
    ...opts,
    staleTime: 5 * 60_000,
    enabled: !!tid && can.conv && (wa.data?.length ?? 0) > 0,
  })
  const templates = useQuery({ queryKey: ["wa-templates", tid], queryFn: () => apiListTemplates(), ...opts, enabled: !!tid && can.conv })
  const mailbox = useQuery({ queryKey: ["email-mailbox", tid], queryFn: apiGetMailbox, ...opts, enabled: !!tid && can.email })
  const postCall = useQuery({ queryKey: ["post-call-settings", tid], queryFn: apiGetPostCallSettings, ...opts, enabled: !!tid && can.settings })
  const team = useQuery({ queryKey: ["users", tid], queryFn: apiGetUsers, ...opts, enabled: !!tid && can.users })
  const wallet = useQuery({ queryKey: ["wallet", tid], queryFn: apiGetWallet, ...opts, enabled: !!tid && can.billing })
  const packs = useQuery({ queryKey: ["my-packs", tid], queryFn: apiGetMyPacks, ...opts, enabled: !!tid && can.billing })
  const calls = useQuery({ queryKey: ["setup-calls", tid], queryFn: () => apiGetCalls(50), ...opts, enabled: !!tid && can.calls })

  // WhatsApp health is a second request: show "checking" until Meta has answered.
  const waStatus: Shown =
    wa.data && wa.data.length > 0 && health.isLoading
      ? { state: "loading", detail: "Checking with Meta…" }
      : read(can.conv, wa, (accounts) => whatsappStatus(accounts, health.data))

  const steps: Step[] = [
    { id: "business", title: "Business details", why: "The AI introduces your business by this name and works in this time zone.", href: "/settings", action: "Edit details", status: read(true, tenant, businessStatus) },
    { id: "agent", title: "AI agent", why: "The voice that answers and makes your calls.", href: "/agents", action: "Set up agent", status: read(can.agents, agents, agentStatus) },
    { id: "phone", title: "Phone number", why: "The number customers call, answered by your AI agent.", href: "/phone-numbers", action: "Manage numbers", status: read(can.agents, numbers, phoneStatus) },
    { id: "knowledge", title: "Knowledge for the AI", why: "Prices, services and FAQs, so answers are right.", href: "/channels/widget", action: "Add knowledge", optional: true, status: read(can.agents, docs, knowledgeStatus) },
    { id: "whatsapp", title: "WhatsApp number", why: "Send confirmations and reply to customers on WhatsApp.", href: "/whatsapp", action: "Connect WhatsApp", status: waStatus },
    { id: "templates", title: "WhatsApp templates", why: "Meta must approve a template before you can message someone first.", href: "/whatsapp/templates", action: "Open templates", status: read(can.conv, templates, templatesStatus) },
    { id: "email", title: "Email mailbox", why: "Emails to customers come from your own address.", href: "/email", action: "Connect email", status: read(can.email, mailbox, emailStatus) },
    { id: "follow-ups", title: "Messages after each call", why: "A thank-you to the customer and a summary to your team.", href: "/settings/notifications", action: "Set up", optional: true, status: read(can.settings, postCall, followUpStatus) },
    { id: "team", title: "Team", why: "People who take over calls and answer the inbox.", href: "/team", action: "Invite people", optional: true, status: read(can.users, team, teamStatus) },
    { id: "billing", title: "Billing", why: "Calls and messages need credit or an active pack.", href: "/billing", action: "Open billing", status: read(can.billing, wallet, (w) => billingStatus(w, packs.data)) },
    { id: "test-call", title: "Test call", why: "Hear your AI agent before your customers do.", href: "/agents", action: "Make a test call", status: read(can.calls, calls, testCallStatus) },
  ]

  const required = steps.filter((s) => !s.optional)
  const finished = required.filter((s) => s.status.state === "done").length
  const broken = steps.filter((s) => s.status.state === "failed")
  const checking = steps.some((s) => s.status.state === "loading")

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["connection-health"] })
    for (const key of ["tenant-me", "phone-numbers", "ai-agents", "knowledge-documents", "whatsapp-accounts", "wa-templates", "email-mailbox", "post-call-settings", "users", "wallet", "my-packs", "setup-calls"])
      qc.invalidateQueries({ queryKey: [key] })
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Setup"
        description="Everything your workspace needs, with its real status checked just now. Each step opens the page where you set it up."
        actions={
          <Button variant="outline" size="sm" onClick={refresh} disabled={checking}>
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", checking && "animate-spin")} />
            Check again
          </Button>
        }
      />

      <div className="mb-5 rounded-lg border border-border bg-card p-4">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-[14px] font-medium">
            {finished === required.length ? "All required steps are done." : `${finished} of ${required.length} required steps done`}
          </p>
          {broken.length > 0 && <p className="text-[12.5px] text-red-700">{broken.length} need{broken.length === 1 ? "s" : ""} attention</p>}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={finished} aria-label="Setup progress">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(finished / required.length) * 100}%` }} />
        </div>
      </div>

      <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {steps.map((s) => {
          const look = ICON[s.status.state]
          const Icon = look.icon
          const needsWork = (["todo", "failed"] as Shown["state"][]).includes(s.status.state)
          return (
            <li key={s.id} data-testid={`step-${s.id}`} data-state={s.status.state} className="flex items-start gap-3 px-4 py-4">
              <Icon aria-hidden className={cn("mt-0.5 h-5 w-5 shrink-0", look.tone)} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <p className="text-[14px] font-medium">{s.title}</p>
                  {s.optional && <span className="text-[11.5px] text-muted-foreground">Optional</span>}
                  <span className={cn("text-[12px]", look.tone.replace("animate-pulse", ""))}>{look.label}</span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-muted-foreground">{s.why}</p>
                <p className={cn("mt-1.5 break-words text-[13px]", s.status.state === "failed" ? "text-red-700" : "text-foreground")}>{s.status.detail}</p>
              </div>
              {s.status.state !== "locked" && (
                <Button asChild size="sm" variant={needsWork ? "default" : "outline"} className="shrink-0">
                  <Link href={s.href}>{needsWork ? s.action : "Open"}</Link>
                </Button>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export type { StepState }
