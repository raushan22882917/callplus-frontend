"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Copy, RotateCw } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiGetAIAgents } from "@/lib/api/endpoints"
import { apiUpdateChannelSettings, type ChannelSettings } from "@/lib/api/channels"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"

interface Field {
  key: string
  label: string
  placeholder?: string
  kind?: "text" | "textarea" | "origins" | "checkbox" | "priority" | "number"
  help?: string
  /** Only shown as active when this other checkbox is ticked. */
  dependsOn?: string
}

const CONFIG_FIELDS: Record<string, Field[]> = {
  sms: [
    {
      key: "from_number",
      label: "Sending number",
      placeholder: "+15551234567",
      help: "Used for staff replies when a thread has no number yet. Leave blank to reply from the number the customer texted.",
    },
  ],
  email: [
    { key: "inbound_address", label: "Inbound address", placeholder: "support@yourcompany.com" },
    {
      key: "reply_to_address",
      label: "Reply-To address",
      placeholder: "support@yourcompany.com",
      help: "Customers who reply land back in the inbox only if this address is routed to the webhook URL.",
    },
  ],
  web_chat: [
    { key: "title", label: "Widget title", placeholder: "Chat with us" },
    { key: "greeting", label: "Greeting", placeholder: "Hi! How can we help?", kind: "textarea" },
    { key: "color", label: "Accent colour", placeholder: "#2563eb" },
    {
      key: "allowed_origins",
      label: "Allowed websites",
      kind: "origins",
      placeholder: "https://www.example.com",
      help: "One origin per line. Leave empty to allow any website.",
    },
    {
      key: "voice_enabled",
      label: "Let visitors talk to the AI agent by voice from their browser",
      kind: "checkbox",
      help: "No phone needed, so callers anywhere in the world can reach you. Share the page /call/<your widget key> or link to it from your site. Each call uses your plan's AI minutes.",
    },
    {
      key: "lead_form",
      label: "Ask visitors for their name and contact details before they chat",
      kind: "checkbox",
      help: "Every visitor becomes a lead in your CRM, with the page they came from.",
    },
    { key: "require_phone", label: "A phone number is required", kind: "checkbox", dependsOn: "lead_form" },
    {
      key: "call_me",
      label: "Let visitors ask the AI agent to call them",
      kind: "checkbox",
      help: "Adds a Call me button, and offers a call when someone asks for one in the chat. The visitor must tick a consent box first.",
    },
    {
      key: "consent_text",
      label: "Consent wording",
      kind: "textarea",
      placeholder: "I agree that {business} may call me on this number about my enquiry.",
      help: "Shown next to the tick box and saved with every request. {business} becomes your business name.",
      dependsOn: "call_me",
    },
    {
      key: "allowed_countries",
      label: "Only call these countries",
      kind: "origins",
      placeholder: "+91",
      help: "Calling codes, one per line. Leave empty to allow any country. Limiting this protects you from calls to unexpected numbers.",
      dependsOn: "call_me",
    },
    {
      key: "max_calls_per_day",
      label: "Most website call requests per day",
      kind: "number",
      placeholder: "50",
      help: "Above this, visitors are told your team will call them and a follow-up task is created instead. Default 50.",
      dependsOn: "call_me",
    },
  ],
  web_form: [
    { key: "success_message", label: "Success message", placeholder: "Thanks, we have received your message." },
    { key: "ticket_priority", label: "Ticket priority", kind: "priority" },
    {
      key: "callback_followup",
      label: "Phone the customer back with the AI agent when they leave a number",
      kind: "checkbox",
    },
    {
      key: "allowed_origins",
      label: "Allowed websites",
      kind: "origins",
      placeholder: "https://www.example.com",
      help: "One origin per line. Leave empty to allow any website.",
    },
  ],
  voicemail: [
    {
      key: "greeting",
      label: "Voicemail greeting",
      kind: "textarea",
      placeholder: "Sorry, we cannot take your call right now. Please leave a message after the beep.",
    },
  ],
}

const CREDENTIAL_FIELDS: Record<string, Field[]> = {
  email: [{ key: "webhook_secret", label: "Webhook secret (sent as X-Webhook-Secret)" }],
}

const EXTERNAL_ID_LABEL: Record<string, string> = {}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 break-all rounded-md border border-stone-200 bg-stone-50 px-2.5 py-2 font-mono text-[11px] text-stone-700 ">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value)
              setCopied(true)
              setTimeout(() => setCopied(false), 1500)
            } catch {
              toast.error("Could not copy; select the text and copy it manually.")
            }
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span className="sr-only">Copy {label}</span>
        </Button>
      </div>
    </div>
  )
}

function initialConfig(settings: ChannelSettings): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {}
  for (const f of CONFIG_FIELDS[settings.channel] ?? []) {
    const v = settings.config[f.key]
    if (f.kind === "checkbox") out[f.key] = v === true
    else if (f.kind === "origins") out[f.key] = Array.isArray(v) ? (v as string[]).join("\n") : ""
    else if (f.kind === "number") out[f.key] = typeof v === "number" ? String(v) : ""
    else out[f.key] = typeof v === "string" ? v : f.kind === "priority" ? "medium" : ""
  }
  return out
}

export function ChannelSettingsDialog({
  settings,
  open,
  onOpenChange,
}: {
  settings: ChannelSettings
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const { currentTenant } = useAuthStore()
  const [config, setConfig] = useState(() => initialConfig(settings))
  const [externalId, setExternalId] = useState(settings.external_id ?? "")
  const [agentId, setAgentId] = useState(settings.ai_agent_id ?? "")
  const [credentials, setCredentials] = useState<Record<string, string>>({})
  const [cleared, setCleared] = useState<Set<string>>(new Set())

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id && open,
  })

  const save = useMutation({
    mutationFn: (rotate: boolean) => {
      const cfg: Record<string, unknown> = {}
      for (const f of CONFIG_FIELDS[settings.channel] ?? []) {
        const v = config[f.key]
        if (f.dependsOn && config[f.dependsOn] !== true) continue // options of something switched off are not saved
        if (f.kind === "number") {
          const n = Number(String(v ?? "").trim())
          if (String(v ?? "").trim() && Number.isInteger(n)) cfg[f.key] = n
        } else if (f.kind === "origins") {
          const list = String(v ?? "")
            .split(/[\n,]/)
            .map((s) => s.trim())
            .filter(Boolean)
          if (list.length) cfg[f.key] = list
        } else if (f.kind === "checkbox") {
          if (v === true) cfg[f.key] = true
        } else if (String(v ?? "").trim()) {
          cfg[f.key] = String(v).trim()
        }
      }
      const creds: Record<string, string> = {}
      for (const [k, v] of Object.entries(credentials)) if (v.trim()) creds[k] = v.trim()
      for (const k of cleared) if (!creds[k]) creds[k] = ""
      return apiUpdateChannelSettings(settings.channel, {
        config: cfg,
        ai_agent_id: agentId || undefined,
        clear_ai_agent: !agentId && !!settings.ai_agent_id,
        external_id: EXTERNAL_ID_LABEL[settings.channel] ? externalId.trim() : undefined,
        credentials: Object.keys(creds).length ? creds : undefined,
        rotate_public_key: rotate || undefined,
      })
    },
    onSuccess: () => {
      toast.success(`${settings.label} settings saved`)
      queryClient.invalidateQueries({ queryKey: ["channel-settings"] })
      setCredentials({})
      setCleared(new Set())
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save", { description: getApiErrorMessage(err) }),
  })

  const credFields = CREDENTIAL_FIELDS[settings.channel] ?? []
  const publicUrlChannel = settings.channel === "web_form" || settings.channel === "email"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{settings.label} settings</DialogTitle>
          <DialogDescription>{settings.setup_notes}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate(false)
          }}
        >
          {settings.webhook_url && <CopyField label="Webhook URL" value={settings.webhook_url} />}
          {settings.widget_snippet && <CopyField label="Embed snippet" value={settings.widget_snippet} />}
          {publicUrlChannel && !settings.webhook_url && (
            <p className="text-xs text-stone-500">Save once to generate the public URL for this channel.</p>
          )}

          {settings.channel !== "voicemail" && (
            <div className="space-y-1.5">
              <Label htmlFor="ch-agent">AI agent that replies</Label>
              <select
                id="ch-agent"
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                className="h-9 w-full rounded-md border border-stone-200 bg-card px-3 text-sm "
              >
                <option value="">None (staff reply from the inbox)</option>
                {(agentsQuery.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {EXTERNAL_ID_LABEL[settings.channel] && (
            <div className="space-y-1.5">
              <Label htmlFor="ch-external">{EXTERNAL_ID_LABEL[settings.channel]}</Label>
              <Input id="ch-external" value={externalId} onChange={(e) => setExternalId(e.target.value)} />
            </div>
          )}

          {(CONFIG_FIELDS[settings.channel] ?? []).map((f) => (
            <div key={f.key} className="space-y-1.5">
              {f.kind === "checkbox" ? (
                <label className={`flex items-start gap-2 text-sm text-stone-700 ${f.dependsOn && config[f.dependsOn] !== true ? "opacity-50" : ""}`}>
                  <input
                    type="checkbox"
                    disabled={!!f.dependsOn && config[f.dependsOn] !== true}
                    checked={config[f.key] === true && (!f.dependsOn || config[f.dependsOn] === true)}
                    onChange={(e) => setConfig({ ...config, [f.key]: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300"
                  />
                  {f.label}
                </label>
              ) : (
                <>
                  <Label htmlFor={`cfg-${f.key}`}>{f.label}</Label>
                  {f.kind === "textarea" || f.kind === "origins" ? (
                    <Textarea
                      id={`cfg-${f.key}`}
                      rows={f.kind === "origins" ? 3 : 2}
                      disabled={!!f.dependsOn && config[f.dependsOn] !== true}
                      value={String(config[f.key] ?? "")}
                      placeholder={f.placeholder}
                      onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })}
                    />
                  ) : f.kind === "priority" ? (
                    <select
                      id={`cfg-${f.key}`}
                      value={String(config[f.key] ?? "medium")}
                      onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })}
                      className="h-9 w-full rounded-md border border-stone-200 bg-card px-3 text-sm "
                    >
                      {["low", "medium", "high", "urgent"].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id={`cfg-${f.key}`}
                      inputMode={f.kind === "number" ? "numeric" : undefined}
                      value={String(config[f.key] ?? "")}
                      placeholder={f.placeholder}
                      onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })}
                    />
                  )}
                </>
              )}
              {f.help && <p className="text-[11px] text-stone-500">{f.help}</p>}
            </div>
          ))}

          {credFields.map((f) => {
            const isSet = settings.credentials_set.includes(f.key) && !cleared.has(f.key)
            return (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`cred-${f.key}`}>{f.label}</Label>
                <div className="flex gap-2">
                  <Input
                    id={`cred-${f.key}`}
                    type="password"
                    autoComplete="off"
                    value={credentials[f.key] ?? ""}
                    placeholder={isSet ? "Saved. Type to replace." : "Not set"}
                    onChange={(e) => setCredentials({ ...credentials, [f.key]: e.target.value })}
                  />
                  {isSet && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCleared(new Set(cleared).add(f.key))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            )
          })}

          <DialogFooter className="gap-2 sm:justify-between">
            {settings.public_key ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={save.isPending}
                onClick={() => {
                  if (window.confirm("Rotating the key breaks every existing embed/webhook that uses the old one. Continue?"))
                    save.mutate(true)
                }}
              >
                <RotateCw className="mr-1.5 h-3.5 w-3.5" />
                Rotate public key
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={save.isPending}>
                {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Save
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
