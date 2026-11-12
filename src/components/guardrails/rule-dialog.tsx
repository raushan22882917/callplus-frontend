"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AgentOption, GuardrailKind, GuardrailRuleInput, KIND_META, KINDS } from "@/lib/api/guardrails"
import { AiWrite } from "@/components/ai/ai-write";

const KEYWORD_KINDS: GuardrailKind[] = ["restricted_topic", "escalate_keyword"]
const TEXT_KINDS: GuardrailKind[] = ["never_reveal", "custom_instruction"]
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Existing rule to edit, or a template/initial draft for a new one. */
  initial: Partial<GuardrailRuleInput> & { id?: string }
  agents: AgentOption[]
  saving: boolean
  onSave: (id: string | undefined, data: GuardrailRuleInput) => void
}

export function RuleDialog({ open, onOpenChange, initial, agents, saving, onSave }: Props) {
  const [kind, setKind] = useState<GuardrailKind>("custom_instruction")
  const [text, setText] = useState("")
  const [keywords, setKeywords] = useState("")
  const [percent, setPercent] = useState("10")
  const [start, setStart] = useState("09:00")
  const [end, setEnd] = useState("18:00")
  const [timezone, setTimezone] = useState("Asia/Kolkata")
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4])
  const [message, setMessage] = useState("")
  const [escalate, setEscalate] = useState(false)
  const [agentId, setAgentId] = useState("")
  const [priority, setPriority] = useState("100")
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    if (!open) return
    const p = (initial.params ?? {}) as Record<string, unknown>
    setKind(initial.kind ?? "custom_instruction")
    setText(initial.text ?? "")
    setKeywords(Array.isArray(p.keywords) ? (p.keywords as string[]).join(", ") : "")
    setPercent(p.percent != null ? String(p.percent) : "10")
    setStart(typeof p.start === "string" ? p.start : "09:00")
    setEnd(typeof p.end === "string" ? p.end : "18:00")
    setTimezone(typeof p.timezone === "string" ? p.timezone : "Asia/Kolkata")
    setDays(Array.isArray(p.days) ? (p.days as number[]) : [0, 1, 2, 3, 4])
    setMessage(typeof p.message === "string" ? p.message : "")
    setEscalate(Boolean(p.escalate))
    setAgentId(initial.ai_agent_id ?? "")
    setPriority(String(initial.priority ?? 100))
    setEnabled(initial.enabled ?? true)
  }, [open, initial])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const params: Record<string, unknown> = {}
    if (KEYWORD_KINDS.includes(kind) || kind === "never_reveal") {
      const list = keywords.split(/[,\n]/).map((k) => k.trim()).filter(Boolean)
      if (list.length) params.keywords = list
    }
    if (kind === "max_discount_percent") params.percent = Number(percent)
    if (kind === "working_hours") Object.assign(params, { start, end, timezone, days })
    if (message.trim()) params.message = message.trim()
    if (escalate && ["restricted_topic", "max_discount_percent", "never_invent_price"].includes(kind)) params.escalate = true
    onSave(initial.id, {
      kind,
      ai_agent_id: agentId || null,
      text: text.trim() || null,
      params,
      enabled,
      priority: Number(priority) || 100,
    })
  }

  const usesText = TEXT_KINDS.includes(kind)
  const usesKeywords = KEYWORD_KINDS.includes(kind) || kind === "never_reveal"
  const canReplace = !["escalate_on_anger", "escalate_low_confidence", "escalate_keyword", "custom_instruction"].includes(kind)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{initial.id ? "Edit guardrail" : "New guardrail"}</DialogTitle>
            <DialogDescription className="text-xs">{KIND_META[kind].help}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="gr-kind" className="text-xs">Rule type</Label>
              <select id="gr-kind" value={kind} onChange={(e) => setKind(e.target.value as GuardrailKind)} className={selectClass}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>{KIND_META[k].label}</option>
                ))}
              </select>
            </div>

            {usesText && (
              <div className="space-y-1.5">
                <Label htmlFor="gr-text" className="text-xs">
                  {kind === "custom_instruction" ? "Instruction" : "What must never be revealed"}
                </Label>
                <Textarea id="gr-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} required className="text-xs" />
              </div>
            )}

            {usesKeywords && (
              <div className="space-y-1.5">
                <Label htmlFor="gr-kw" className="text-xs">
                  Keywords (comma separated, any language){kind === "never_reveal" ? ", optional" : ""}
                </Label>
                <Textarea id="gr-kw" rows={2} value={keywords} onChange={(e) => setKeywords(e.target.value)} required={KEYWORD_KINDS.includes(kind)} placeholder="manager, complaint, शिकायत" className="text-xs" />
              </div>
            )}

            {kind === "max_discount_percent" && (
              <div className="space-y-1.5">
                <Label htmlFor="gr-pct" className="text-xs">Maximum discount (%)</Label>
                <Input id="gr-pct" type="number" min={0} max={100} step="0.5" value={percent} onChange={(e) => setPercent(e.target.value)} required className="text-xs" />
              </div>
            )}

            {kind === "working_hours" && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="gr-start" className="text-xs">From</Label>
                    <Input id="gr-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} className="text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gr-end" className="text-xs">To</Label>
                    <Input id="gr-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="text-xs" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gr-tz" className="text-xs">Timezone</Label>
                    <Input id="gr-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="text-xs" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d, i) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort()))}
                      aria-pressed={days.includes(i)}
                      className={`rounded-md border px-2.5 py-1 text-xs ${days.includes(i) ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(canReplace || kind === "working_hours" || kind.startsWith("escalate")) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2"><Label htmlFor="gr-msg" className="text-xs">Message the caller hears instead (optional)</Label><AiWrite kind="message" value={message} onApply={setMessage} context={{ Purpose: "What an AI phone agent politely says when it cannot help with a request" }} /></div>
                <Textarea id="gr-msg" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Leave empty for the built-in safe message" className="text-xs" />
              </div>
            )}

            {["restricted_topic", "max_discount_percent", "never_invent_price"].includes(kind) && (
              <div className="flex items-center justify-between rounded-md border p-3">
                <Label htmlFor="gr-esc" className="text-xs">Also hand over to a human when triggered</Label>
                <Switch id="gr-esc" checked={escalate} onCheckedChange={setEscalate} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="gr-agent" className="text-xs">Applies to</Label>
                <select id="gr-agent" value={agentId} onChange={(e) => setAgentId(e.target.value)} className={selectClass}>
                  <option value="">All agents</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gr-prio" className="text-xs">Priority (lower runs first)</Label>
                <Input id="gr-prio" type="number" min={0} max={10000} value={priority} onChange={(e) => setPriority(e.target.value)} className="text-xs" />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="gr-enabled" className="text-xs">Enabled</Label>
              <Switch id="gr-enabled" checked={enabled} onCheckedChange={setEnabled} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="text-xs">Cancel</Button>
            <Button type="submit" disabled={saving} className="text-xs">{saving ? "Saving..." : "Save guardrail"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
