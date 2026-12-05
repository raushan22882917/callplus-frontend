/**
 * The onboarding checklist: each step reads the workspace's real data and says
 * where it stands. Nothing here writes anything; every "Connect" goes to the
 * page that already does that job, so setup can never leave a half-saved state.
 */
import type { AIAgent, Call, PhoneNumber, TeamMember, Tenant, WhatsAppAccount } from "@/lib/types/api"
import type { ConnectionHealth } from "@/lib/api/connection-health"
import type { KnowledgeDocument } from "@/lib/api/knowledge"
import type { Mailbox } from "@/lib/api/mailbox"
import type { MyPacks } from "@/lib/api/packs"
import type { PostCallSettings } from "@/lib/types/api"
import type { WalletSummary } from "@/lib/api/wallet"
import type { WhatsAppTemplate } from "@/lib/api/whatsapp-templates"

/** done: finished. todo: needs the user. waiting: someone else (Meta) is on it. failed: was set up, now broken. */
export type StepState = "done" | "todo" | "waiting" | "failed"

export interface StepStatus {
  state: StepState
  /** One line of real data: the number, the address, the count. */
  detail: string
}

export const formatRupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function businessStatus(t: Tenant): StepStatus {
  const missing = [!t.name?.trim() && "name", !t.industry && "industry", !t.timezone && "time zone"].filter(Boolean)
  if (missing.length) return { state: "todo", detail: `Add your ${missing.join(", ")}.` }
  return { state: "done", detail: `${t.name} · ${t.industry} · ${t.timezone}` }
}

export function phoneStatus(numbers: PhoneNumber[]): StepStatus {
  if (numbers.length === 0) return { state: "todo", detail: "No phone number yet. Request one so customers can call you." }
  const answered = numbers.filter((n) => n.ai_agent_id)
  const list = numbers.map((n) => n.e164_number).join(", ")
  if (answered.length === 0) return { state: "todo", detail: `${list}: no AI agent answers it yet. Pick one on the number.` }
  return { state: "done", detail: `${list}${answered.length < numbers.length ? ` (${answered.length} of ${numbers.length} answered by AI)` : " · answered by AI"}` }
}

export function agentStatus(agents: AIAgent[]): StepStatus {
  const active = agents.filter((a) => a.status === "active")
  if (active.length) return { state: "done", detail: active.map((a) => `${a.name} (${a.language})`).join(", ") }
  if (agents.length) return { state: "todo", detail: `${agents.length} agent${agents.length > 1 ? "s" : ""} saved, none switched on.` }
  return { state: "todo", detail: "Create the AI agent that answers your calls." }
}

export function knowledgeStatus(docs: KnowledgeDocument[]): StepStatus {
  if (docs.length === 0) return { state: "todo", detail: "Add your prices, services and FAQs so the AI answers correctly." }
  return { state: "done", detail: `${docs.length} document${docs.length > 1 ? "s" : ""} the AI can answer from.` }
}

export function whatsappStatus(accounts: WhatsAppAccount[], health?: ConnectionHealth): StepStatus {
  if (accounts.length === 0) return { state: "todo", detail: "Connect your WhatsApp Business number." }
  const results = accounts.map((a) => ({ a, h: health?.results.find((r) => r.id === `whatsapp:${a.id}`) }))
  const working = results.filter((r) => r.h?.state === "working")
  const broken = results.filter((r) => r.h?.state === "failed")
  if (broken.length && !working.length)
    return { state: "failed", detail: `${broken.map((r) => r.a.display_phone_number).join(", ")}: ${broken[0].h!.message}` }
  if (working.length)
    return {
      state: "done",
      detail: `${working.map((r) => r.a.display_phone_number).join(", ")} · checked with Meta${broken.length ? `; ${broken.length} other number not working` : ""}`,
    }
  return { state: "waiting", detail: `${accounts.map((a) => a.display_phone_number).join(", ")} · could not check with Meta right now.` }
}

export function templatesStatus(templates: WhatsAppTemplate[]): StepStatus {
  const sent = templates.filter((t) => t.status !== "DRAFT")
  const approved = templates.filter((t) => t.status === "APPROVED")
  const pending = templates.filter((t) => t.status === "PENDING")
  const rejected = templates.filter((t) => t.status === "REJECTED")
  if (sent.length === 0)
    return { state: "todo", detail: templates.length ? `${templates.length} draft${templates.length > 1 ? "s" : ""}, none sent to Meta yet.` : "Add message templates and send them to Meta." }
  const parts = [approved.length && `${approved.length} approved`, pending.length && `${pending.length} waiting for Meta`, rejected.length && `${rejected.length} rejected`].filter(Boolean).join(", ")
  if (approved.length) return { state: "done", detail: parts }
  if (pending.length) return { state: "waiting", detail: `${parts}. Meta usually decides within 24 hours.` }
  return { state: "failed", detail: `${parts}. Fix and send again.` }
}

export function emailStatus(box: Mailbox): StepStatus {
  if (box.status === "connected" && box.from_email) {
    const how = box.mode === "gmail" ? "Gmail" : box.mode === "microsoft" ? "Microsoft 365" : "SMTP"
    return { state: "done", detail: `${box.from_email} · ${how}` }
  }
  if (box.status === "error") return { state: "failed", detail: box.last_error || "The mailbox stopped working. Connect it again." }
  return { state: "todo", detail: "Connect Gmail, Microsoft 365 or SMTP so emails come from your own address." }
}

export function followUpStatus(s: PostCallSettings): StepStatus {
  if (!s.enabled) return { state: "todo", detail: "Off. Turn on the thank-you and summary sent after each call." }
  const to = [s.customer_whatsapp && "WhatsApp", s.customer_email && "email", s.staff_email && "team email"].filter(Boolean)
  if (to.length === 0) return { state: "todo", detail: "On, but no channel is picked." }
  return { state: "done", detail: `On · ${to.join(", ")}` }
}

export function teamStatus(members: TeamMember[]): StepStatus {
  const active = members.filter((m) => m.status === "active").length
  const invited = members.filter((m) => m.status === "invited").length
  if (active + invited <= 1) return { state: "todo", detail: "Only you so far. Invite the people who take over calls." }
  return { state: "done", detail: `${active} active${invited ? `, ${invited} invited` : ""}` }
}

export function billingStatus(w: WalletSummary, packs?: MyPacks): StepStatus {
  const balance = formatRupees(w.balance_paise)
  const held = packs ? Object.keys(packs.held).length : 0
  if (held) return { state: "done", detail: `${held} pack${held > 1 ? "s" : ""} active · wallet ${balance}` }
  // `active` means the workspace pays from the wallet (pay-as-you-go): only then does a low balance stop calls.
  if (w.active) {
    if (w.balance_paise <= 0) return { state: "failed", detail: `Wallet ${balance}. Calls are paused until you add credit.` }
    if (w.low) return { state: "todo", detail: `Pay-as-you-go · wallet ${balance} is running low.` }
    return { state: "done", detail: `Pay-as-you-go · wallet ${balance}` }
  }
  if (!packs) return { state: "done", detail: `Wallet ${balance}` }
  if (packs.why_not?.includes("legacy")) return { state: "done", detail: "Unlimited access (legacy plan). Nothing to pay." }
  if (packs.why_not) return { state: "done", detail: packs.why_not.split(".")[0] + "." }
  return { state: "todo", detail: "No active pack. Buy a call, WhatsApp or email pack to start." }
}

export function testCallStatus(calls: Call[]): StepStatus {
  const done = calls.filter((c) => c.status === "completed")
  if (done.length === 0) return { state: "todo", detail: "Make a test call to hear your AI agent before customers do." }
  return { state: "done", detail: `${done.length}${done.length >= 50 ? "+" : ""} completed call${done.length > 1 ? "s" : ""}` }
}
