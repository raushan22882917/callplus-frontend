"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { EmptyState } from "@/components/app/empty-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { apiGetAIAgents, apiGetPhoneNumbers } from "@/lib/api/endpoints"
import { apiGetChannelSettings, apiGetWebChatStatus, apiUpdateChannelSettings } from "@/lib/api/channels"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import { FormFieldsBuilder } from "./form-fields-builder"
import { InstallPanel } from "./install-panel"
import { TemplateThumb, WidgetPreview, type PreviewView } from "./widget-preview"
import { KnowledgeSections } from "./widget-knowledge"
import {
  DEFAULT_DESIGN,
  SWATCHES,
  TEMPLATES,
  designFromConfig,
  designToConfig,
  formReport,
  knowledgeErrors,
  parseOrigins,
  previewConfig,
  type WidgetDesign,
} from "./widget-design"

export const STEPS = [
  { id: "look", title: "Look and feel", blurb: "Name it, colour it, pick the AI agent that replies." },
  { id: "answers", title: "Answers", blurb: "Use your knowledge base and suggest first questions." },
  { id: "questions", title: "Questions", blurb: "Choose what visitors are asked, and whether they can ask for a call." },
  { id: "install", title: "Install", blurb: "Put the chat on your website and check it is connected." },
  { id: "live", title: "Go live", blurb: "Review and switch it on." },
] as const

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-foreground">{label}</p>
        {hint ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch className="shrink-0" checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  )
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-2.5 text-[13px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"

/** What must be fixed before moving on from a step. */
export function stepBlockers(index: number, design: WidgetDesign): string[] {
  if (index === 0) {
    const out: string[] = []
    if (!design.title.trim()) out.push("Give your chat a name.")
    if (!/^#[0-9a-fA-F]{3,8}$/.test(design.color)) out.push("Use a colour like #2563eb.")
    return out
  }
  if (index === 1) {
    const e = knowledgeErrors(design)
    return [e.quick_replies, e.fallback].filter((x): x is string => Boolean(x))
  }
  if (index === 2) return design.lead_form && formReport(design.form_fields).blocking ? ["Fix the highlighted questions first."] : []
  if (index === 3) {
    const { invalid } = parseOrigins(design.allowed_origins)
    return invalid.length ? ["One of the website addresses isn't valid."] : []
  }
  return []
}

export function SetupWizard() {
  const queryClient = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("integrations.manage")
  const [step, setStep] = React.useState(0)
  const [reached, setReached] = React.useState(0)
  const [design, setDesign] = React.useState<WidgetDesign>(DEFAULT_DESIGN)
  const [enabled, setEnabled] = React.useState(false)
  const [agentId, setAgentId] = React.useState("")
  const [loadedFor, setLoadedFor] = React.useState<string | null>(null)

  const settings = useQuery({ queryKey: ["channel-settings", currentTenant?.id], queryFn: apiGetChannelSettings, enabled: !!currentTenant?.id })
  const agents = useQuery({ queryKey: ["ai-agents", currentTenant?.id], queryFn: apiGetAIAgents, enabled: !!currentTenant?.id })
  const numbers = useQuery({ queryKey: ["phone-numbers", currentTenant?.id], queryFn: apiGetPhoneNumbers, enabled: !!currentTenant?.id })
  const connection = useQuery({ queryKey: ["web-chat-status"], queryFn: apiGetWebChatStatus, enabled: step === 4, retry: false })
  const row = settings.data?.find((c) => c.channel === "web_chat")

  // Load the saved chat once per workspace; after that the form is the source of truth until saved.
  if (row && loadedFor !== (currentTenant?.id ?? null)) {
    setLoadedFor(currentTenant?.id ?? null)
    setDesign(designFromConfig(row.config))
    setEnabled(row.enabled)
    setAgentId(row.ai_agent_id ?? "")
  }

  const set = <K extends keyof WidgetDesign>(key: K, value: WidgetDesign[K]) => setDesign((d) => ({ ...d, [key]: value }))

  const save = useMutation({
    mutationFn: (live: boolean) =>
      apiUpdateChannelSettings("web_chat", {
        enabled: live,
        ai_agent_id: agentId || undefined,
        clear_ai_agent: !agentId && !!row?.ai_agent_id,
        config: { ...(row?.config ?? {}), ...designToConfig(design) },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["channel-settings"] }),
  })

  const blockers = stepBlockers(step, design)
  const hexOk = /^#[0-9a-fA-F]{3,8}$/.test(design.color)
  const business = currentTenant?.name || "us"
  const preview = React.useMemo(() => previewConfig(design, business), [design, business])
  const previewView: PreviewView = step === 2 && design.lead_form ? "lead" : "chat"

  const goTo = (index: number) => {
    setStep(index)
    setReached((r) => Math.max(r, index))
  }

  const next = async () => {
    if (blockers.length) return
    if (canManage) {
      // Reaching Install switches the chat on, so the embed code, the test page and the connection check all work.
      const live = enabled || step + 1 >= 3
      try {
        await save.mutateAsync(live)
        if (live && !enabled) setEnabled(true)
      } catch (err) {
        toast.error("Could not save", { description: getApiErrorMessage(err) })
        return
      }
    }
    goTo(Math.min(step + 1, STEPS.length - 1))
  }

  const finish = async () => {
    if (canManage) {
      try {
        await save.mutateAsync(enabled)
      } catch (err) {
        toast.error("Could not save", { description: getApiErrorMessage(err) })
        return
      }
    }
    toast.success(enabled ? "Your chat is live" : "Saved. Your chat is switched off")
  }

  return (
    <div>
      <PageHeader
        title="Set up your chat"
        description="Five short steps. You can change anything later in Chat widget settings."
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/channels/widget">All settings</Link>
          </Button>
        }
      />

      {settings.isLoading ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
          <Skeleton className="h-[560px]" />
          <Skeleton className="h-[560px]" />
        </div>
      ) : !row ? (
        <EmptyState title="Chat widget not available" description="Your account can't see this channel's settings." />
      ) : (
        <>
          <nav aria-label="Setup steps" className="mb-8">
            <ol className="grid gap-2 sm:grid-cols-5">
              {STEPS.map((s, i) => {
                const done = i < step
                const current = i === step
                const clickable = i <= reached
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() => goTo(i)}
                      aria-current={current ? "step" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        current ? "border-[#2b84ff] bg-card" : "border-border bg-card",
                        clickable && !current && "hover:border-stone-400",
                        !clickable && "opacity-60"
                      )}
                    >
                      <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold", current ? "bg-primary text-white" : done ? "bg-emerald-600 text-white" : "bg-stone-100 text-stone-500")}>
                        {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
                      </span>
                      <span className="min-w-0 truncate text-[13px] font-medium">{s.title}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_440px]">
            <div className="min-w-0">
              <div className="mb-5">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em]">
                  Step {step + 1}: {STEPS[step].title}
                </h2>
                <p className="mt-1 text-[13.5px] text-muted-foreground">{STEPS[step].blurb}</p>
              </div>
              {!canManage && (
                <p role="status" className="mb-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
                  You can look around, but only people who manage integrations can change the chat.
                </p>
              )}

              {step === 0 && (
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <Label htmlFor="wz-title">Chat name</Label>
                    <Input id="wz-title" value={design.title} maxLength={60} disabled={!canManage} onChange={(e) => set("title", e.target.value)} />
                    <p className="text-[12.5px] text-muted-foreground">Shown at the top of the chat, usually your business name.</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Colour</Label>
                    <div className="flex flex-wrap items-center gap-2">
                      {SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          disabled={!canManage}
                          onClick={() => set("color", c)}
                          aria-label={`Use ${c}`}
                          className={cn("grid h-7 w-7 place-items-center rounded-full border border-black/10", design.color.toLowerCase() === c && "ring-2 ring-stone-900 ring-offset-2")}
                          style={{ background: c }}
                        >
                          {design.color.toLowerCase() === c ? <Check className="h-3.5 w-3.5 text-white" /> : null}
                        </button>
                      ))}
                      <Input value={design.color} onChange={(e) => set("color", e.target.value)} className={cn("h-8 w-28 font-mono text-[12.5px]", !hexOk && "border-red-500")} aria-label="Hex colour" disabled={!canManage} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Style</Label>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {TEMPLATES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          disabled={!canManage}
                          onClick={() => set("template", t.id)}
                          aria-pressed={design.template === t.id}
                          className={cn("overflow-hidden rounded-lg border bg-card text-left transition-colors", design.template === t.id ? "border-stone-900 ring-1 ring-stone-900" : "border-border hover:border-stone-300")}
                        >
                          <TemplateThumb template={t.id} color={hexOk ? design.color : "#2563eb"} />
                          <p className="border-t border-border px-3 py-2 text-[13px] font-medium">{t.name}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Position</Label>
                      <div className="inline-flex rounded-md border border-input bg-card p-0.5">
                        {(["left", "right"] as const).map((p) => (
                          <button key={p} type="button" disabled={!canManage} onClick={() => set("position", p)} aria-pressed={design.position === p} className={cn("h-7 rounded px-4 text-[13px] capitalize", design.position === p ? "bg-primary text-white" : "text-stone-600")}>
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wz-launch">Button label</Label>
                      <Input id="wz-launch" value={design.launcher_label} maxLength={30} placeholder="Icon only" disabled={!canManage} onChange={(e) => set("launcher_label", e.target.value)} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wz-greeting">First message</Label>
                    <Textarea id="wz-greeting" rows={2} value={design.greeting} maxLength={300} placeholder="Hi! How can we help you today?" disabled={!canManage} onChange={(e) => set("greeting", e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wz-agent">AI agent that replies</Label>
                    <select id="wz-agent" className={selectClass} value={agentId} disabled={!canManage} onChange={(e) => setAgentId(e.target.value)}>
                      <option value="">None: my team replies from the Inbox</option>
                      {(agents.data ?? []).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    {!agentId && <p className="text-[12.5px] text-amber-700">With no AI agent, visitors wait for a person. Pick one for instant answers and AI call-backs.</p>}
                  </div>
                </div>
              )}

              {step === 1 && <KnowledgeSections design={design} set={set} canManage={canManage} />}

              {step === 2 && (
                <div className="space-y-8">
                  <div>
                    <Toggle label="Ask visitors for their details before they chat" hint="Every visitor becomes a lead in your CRM, with everything they answer saved under your own question labels." checked={design.lead_form} onChange={(v) => set("lead_form", v)} disabled={!canManage} />
                    {design.lead_form && (
                      <div className="mt-4 space-y-6">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor="wz-head">Form heading</Label>
                            <Input id="wz-head" value={design.lead_heading} maxLength={80} placeholder="Start a conversation" disabled={!canManage} onChange={(e) => set("lead_heading", e.target.value)} />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="wz-btn">Button text</Label>
                            <Input id="wz-btn" value={design.button_label} maxLength={30} placeholder="Start chat" disabled={!canManage} onChange={(e) => set("button_label", e.target.value)} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="wz-intro">Short intro</Label>
                          <Input id="wz-intro" value={design.lead_intro} maxLength={200} placeholder="Tell us how to reach you and we will take it from here." disabled={!canManage} onChange={(e) => set("lead_intro", e.target.value)} />
                        </div>
                        <div className="space-y-3">
                          <div>
                            <p className="text-[13.5px] font-medium">Your questions</p>
                            <p className="text-[12.5px] text-muted-foreground">
                              {design.form_fields.length === 0 ? "Visitors currently see the classic form: name, phone, email and a message." : "Visitors see exactly these, in this order."}
                            </p>
                          </div>
                          <FormFieldsBuilder fields={design.form_fields} onChange={(f) => set("form_fields", f)} disabled={!canManage} />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-border pt-6">
                    <Toggle label="Let visitors ask the AI agent to call them" hint="Adds a Call me button. The visitor must tick a consent box first, and it is saved with the lead." checked={design.call_me} onChange={(v) => set("call_me", v)} disabled={!canManage} />
                    {design.call_me && (
                      <div className="mt-4 space-y-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="wz-consent">Consent wording</Label>
                          <Textarea id="wz-consent" rows={2} value={design.consent_text} maxLength={500} placeholder="I agree that {business} may call me on this number about my enquiry." disabled={!canManage} onChange={(e) => set("consent_text", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="wz-from">Call visitors from</Label>
                          <select id="wz-from" className={selectClass} value={design.call_from_number} disabled={!canManage} onChange={(e) => set("call_from_number", e.target.value)}>
                            <option value="">Choose automatically (recommended)</option>
                            {(numbers.data ?? []).map((n) => (
                              <option key={n.id} value={n.e164_number}>
                                {n.e164_number}
                              </option>
                            ))}
                          </select>
                          {numbers.isSuccess && numbers.data.length === 0 ? (
                            <p className="text-[12.5px] text-amber-700">
                              You have no phone number yet, so the AI cannot call. Visitors will be told your team will call, and a follow-up task is created.{" "}
                              <Link href="/phone-numbers" className="font-medium underline underline-offset-2">
                                Add a number
                              </Link>
                            </p>
                          ) : (
                            <p className="text-[12.5px] text-muted-foreground">Automatic picks one of your numbers from the visitor&apos;s own country when it can, so the call looks local.</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 3 && <InstallPanel snippet={row.widget_snippet} origins={design.allowed_origins} onOrigins={(v) => set("allowed_origins", v)} canManage={canManage} active />}

              {step === 4 && (
                <div className="space-y-6">
                  <Toggle label="Chat is live on my website" hint="Switch off to hide the chat everywhere without removing the code." checked={enabled} onChange={setEnabled} disabled={!canManage} />
                  <ul className="divide-y divide-border rounded-lg border border-border bg-card text-[13px]" aria-label="Summary">
                    <SummaryRow label="Chat" value={`${design.title.trim() || "Untitled"} · ${design.template} · ${design.position}`} ok />
                    <SummaryRow label="Replies by" value={agents.data?.find((a) => a.id === agentId)?.name ?? "Your team, from the Inbox"} ok={!!agentId} note={agentId ? undefined : "Pick an AI agent in step 1 for instant answers."} />
                    <SummaryRow label="Knowledge base" value={design.use_knowledge ? (design.kb_only ? "Answers only from your documents" : "Used for every answer") : "Not used"} ok={design.use_knowledge} />
                    <SummaryRow label="Questions" value={!design.lead_form ? "None: visitors just chat" : design.form_fields.length ? `${design.form_fields.length} of your own questions` : "The classic form"} ok />
                    <SummaryRow label="Call me" value={design.call_me ? `On${design.call_from_number ? `, from ${design.call_from_number}` : ""}` : "Off"} ok />
                    <SummaryRow label="Connected" value={connection.data?.connected ? connection.data.sites.map((s) => s.site).join(", ") : "Not seen on a website yet"} ok={!!connection.data?.connected} note={connection.data?.connected ? undefined : "That's fine if you haven't pasted the code yet."} />
                  </ul>
                  <div className="rounded-lg border border-border bg-stone-50 p-4 text-[13px] leading-relaxed">
                    <p className="font-medium">Where your data goes</p>
                    <p className="mt-1 text-muted-foreground">
                      Every visitor appears in{" "}
                      <Link href="/crm/chat-leads" className="font-medium text-foreground underline underline-offset-2">
                        Chat leads
                      </Link>{" "}
                      with their answers, the page they came from, and whether they agreed to a call. They are also added to your CRM and customers, can be exported as CSV, and are sent to your webhooks as <code className="rounded bg-white px-1">lead.captured</code>.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <Button type="button" variant="ghost" disabled={step === 0 || save.isPending} onClick={() => goTo(step - 1)}>
                  Back
                </Button>
                <div className="flex items-center gap-3">
                  {blockers[0] && (
                    <p role="alert" className="text-[12.5px] text-red-600">
                      {blockers[0]}
                    </p>
                  )}
                  {step < STEPS.length - 1 ? (
                    <Button type="button" onClick={next} disabled={blockers.length > 0 || save.isPending}>
                      {save.isPending ? "Saving..." : step === 2 ? "Save and get the code" : "Save and continue"}
                    </Button>
                  ) : (
                    <Button type="button" onClick={finish} disabled={save.isPending}>
                      {save.isPending ? "Saving..." : "Finish"}
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:sticky lg:top-6">
              <WidgetPreview config={preview} view={previewView} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function SummaryRow({ label, value, ok, note }: { label: string; value: string; ok: boolean; note?: string }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span className={cn("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full text-white", ok ? "bg-emerald-600" : "bg-amber-500")} aria-hidden>
        {ok ? <Check className="h-3 w-3" /> : <span className="text-[10px] font-bold leading-none">!</span>}
      </span>
      <div className="min-w-0">
        <p className="text-[12px] uppercase tracking-wide text-stone-500">{label}</p>
        <p className="break-words font-medium">{value}</p>
        {note ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{note}</p> : null}
      </div>
    </li>
  )
}
