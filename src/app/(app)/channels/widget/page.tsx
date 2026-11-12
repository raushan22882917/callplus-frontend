"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Check, Copy } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { Section } from "@/components/app/section"
import { EmptyState } from "@/components/app/empty-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { TemplateThumb, WidgetPreview } from "@/components/channels/widget-preview"
import { KnowledgeSections } from "@/components/channels/widget-knowledge"
import {
  DEFAULT_DESIGN,
  SWATCHES,
  TEMPLATES,
  designFromConfig,
  designToConfig,
  knowledgeErrors,
  previewConfig,
  type WidgetDesign,
} from "@/components/channels/widget-design"
import { apiGetChannelSettings, apiUpdateChannelSettings } from "@/lib/api/channels"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import { AiWrite } from "@/components/ai/ai-write";

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div>
        <p className="text-[13px] font-medium text-foreground">{label}</p>
        {hint ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{hint}</p> : null}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  )
}

export default function WidgetDesignerPage() {
  const queryClient = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("integrations.manage")
  const [design, setDesign] = React.useState<WidgetDesign>(DEFAULT_DESIGN)
  const [enabled, setEnabled] = React.useState(false)
  const [loadedFor, setLoadedFor] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)

  const settings = useQuery({
    queryKey: ["channel-settings", currentTenant?.id],
    queryFn: apiGetChannelSettings,
    enabled: !!currentTenant?.id,
  })
  const row = settings.data?.find((c) => c.channel === "web_chat")

  // Load the saved design once per workspace; after that the form is the source of truth until saved.
  React.useEffect(() => {
    if (row && loadedFor !== currentTenant?.id) {
      setDesign(designFromConfig(row.config))
      setEnabled(row.enabled)
      setLoadedFor(currentTenant?.id ?? null)
    }
  }, [row, loadedFor, currentTenant?.id])

  const set = <K extends keyof WidgetDesign>(key: K, value: WidgetDesign[K]) => setDesign((d) => ({ ...d, [key]: value }))

  const save = useMutation({
    mutationFn: () =>
      apiUpdateChannelSettings("web_chat", { enabled, config: { ...(row?.config ?? {}), ...designToConfig(design) } }),
    onSuccess: () => {
      toast.success("Chat widget saved", { description: "Your website picks the changes up on the next page load." })
      queryClient.invalidateQueries({ queryKey: ["channel-settings"] })
    },
    onError: (err) => toast.error("Could not save", { description: getApiErrorMessage(err) }),
  })

  const preview = React.useMemo(() => previewConfig(design, currentTenant?.name || "us"), [design, currentTenant?.name])
  const hexOk = /^#[0-9a-fA-F]{3,8}$/.test(design.color)
  const kbErrors = knowledgeErrors(design)
  const kbOk = !kbErrors.quick_replies && !kbErrors.fallback

  const copy = async () => {
    if (!row?.widget_snippet) return
    await navigator.clipboard.writeText(row.widget_snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div>
      <PageHeader
        title="Chat widget"
        description="Choose how the chat on your website looks and what it asks visitors. The preview is the real widget."
        actions={
          <>
            <Button asChild size="sm" variant="outline">
              <Link href="/channels/widget/setup">Setup wizard</Link>
            </Button>
            {canManage ? (
              <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending || !hexOk || !kbOk}>
                {save.isPending ? "Saving..." : "Save changes"}
              </Button>
            ) : null}
          </>
        }
      />

      {settings.isLoading ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_460px]">
          <Skeleton className="h-[600px]" />
          <Skeleton className="h-[600px]" />
        </div>
      ) : !row ? (
        <EmptyState title="Chat widget not available" description="Your account can't see this channel's settings." />
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_460px]">
          <div>
            <Section className="md:grid-cols-1" title="Template" description="The overall style. You can still change colours and wording below.">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!canManage}
                    onClick={() => set("template", t.id)}
                    aria-pressed={design.template === t.id}
                    className={cn(
                      "overflow-hidden rounded-lg border bg-card text-left transition-colors",
                      design.template === t.id ? "border-stone-900 ring-1 ring-stone-900" : "border-border hover:border-stone-300"
                    )}
                  >
                    <TemplateThumb template={t.id} color={hexOk ? design.color : "#2563eb"} />
                    <div className="border-t border-border px-3 py-2">
                      <p className="text-[13px] font-medium">{t.name}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{t.blurb}</p>
                    </div>
                  </button>
                ))}
              </div>
            </Section>

            <Section className="md:grid-cols-1" title="Brand" description="Name, colour and where it sits on the page.">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="w-title">Name</Label>
                    <Input id="w-title" value={design.title} maxLength={60} onChange={(e) => set("title", e.target.value)} disabled={!canManage} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="w-sub">Subtitle</Label>
                    <Input id="w-sub" value={design.subtitle} maxLength={80} placeholder="Online · replies in a moment" onChange={(e) => set("subtitle", e.target.value)} disabled={!canManage} />
                  </div>
                </div>
                <div className="space-y-1.5">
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
                    <Input
                      value={design.color}
                      onChange={(e) => set("color", e.target.value)}
                      className={cn("h-8 w-28 font-mono text-[12.5px]", !hexOk && "border-red-500")}
                      aria-label="Hex colour"
                      disabled={!canManage}
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Position</Label>
                    <div className="inline-flex rounded-md border border-input bg-card p-0.5">
                      {(["left", "right"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          disabled={!canManage}
                          onClick={() => set("position", p)}
                          className={cn("h-7 rounded px-4 text-[13px] capitalize", design.position === p ? "bg-primary text-white" : "text-stone-600")}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="w-launch">Button label</Label>
                    <Input id="w-launch" value={design.launcher_label} maxLength={30} placeholder="Icon only" onChange={(e) => set("launcher_label", e.target.value)} disabled={!canManage} />
                  </div>
                </div>
              </div>
            </Section>

            <Section className="md:grid-cols-1" title="Conversation" description="What visitors see first.">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2"><Label htmlFor="w-greeting">Greeting message</Label>{canManage ? <AiWrite kind="greeting" value={design.greeting} onApply={(t) => set("greeting", t.slice(0, 300))} context={{ "Chat title": design.title }} /> : null}</div>
                <Textarea id="w-greeting" rows={2} value={design.greeting} maxLength={300} placeholder="Hi! How can we help you today?" onChange={(e) => set("greeting", e.target.value)} disabled={!canManage} />
                <p className="text-[12.5px] text-muted-foreground">Sent as the first message when someone starts a chat.</p>
              </div>
            </Section>

            <KnowledgeSections design={design} set={set} canManage={canManage} />

            <Section className="md:grid-cols-1" title="Visitor details" description="Ask for contact details before the chat starts. Each visitor becomes a lead in your CRM.">
              <div className="divide-y divide-border">
                <Toggle label="Ask for name and contact details first" checked={design.lead_form} onChange={(v) => set("lead_form", v)} disabled={!canManage} />
                {design.lead_form && (
                  <div className="space-y-4 py-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="w-head">Form heading</Label>
                        <Input id="w-head" value={design.lead_heading} maxLength={80} placeholder="Start a conversation" onChange={(e) => set("lead_heading", e.target.value)} disabled={!canManage} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="w-btn">Button text</Label>
                        <Input id="w-btn" value={design.button_label} maxLength={30} placeholder="Start chat" onChange={(e) => set("button_label", e.target.value)} disabled={!canManage} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2"><Label htmlFor="w-intro">Short intro</Label>{canManage ? <AiWrite kind="message" value={design.lead_intro} onApply={(t) => set("lead_intro", t.slice(0, 200))} context={{ Purpose: "A short line above a contact form on a website chat" }} /> : null}</div>
                      <Input id="w-intro" value={design.lead_intro} maxLength={200} placeholder="Tell us how to reach you and we will take it from here." onChange={(e) => set("lead_intro", e.target.value)} disabled={!canManage} />
                    </div>
                    <Toggle label="Phone number is required" checked={design.require_phone} onChange={(v) => set("require_phone", v)} disabled={!canManage} />
                    <Toggle label="Show an email field" checked={design.show_email} onChange={(v) => set("show_email", v)} disabled={!canManage} />
                    <Toggle label="Show a “How can we help?” field" checked={design.show_message} onChange={(v) => set("show_message", v)} disabled={!canManage} />
                  </div>
                )}
                <Toggle
                  label="Let visitors ask the AI agent to call them"
                  hint="Adds a Call me button. The visitor must tick a consent box first."
                  checked={design.call_me}
                  onChange={(v) => set("call_me", v)}
                  disabled={!canManage}
                />
                {design.call_me && (
                  <div className="space-y-1.5 py-4">
                    <Label htmlFor="w-consent">Consent wording</Label>
                    <Textarea id="w-consent" rows={2} value={design.consent_text} maxLength={500} placeholder="I agree that {business} may call me on this number about my enquiry." onChange={(e) => set("consent_text", e.target.value)} disabled={!canManage} />
                  </div>
                )}
              </div>
            </Section>

            <Section className="md:grid-cols-1" title="Where it runs" description="Only these websites can load the chat. Leave empty to allow any website.">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="w-origins">Allowed websites</Label>
                  <Textarea id="w-origins" rows={3} value={design.allowed_origins} placeholder={"https://www.example.com\nhttps://example.com"} onChange={(e) => set("allowed_origins", e.target.value)} disabled={!canManage} className="font-mono text-[12.5px]" />
                  <p className="text-[12.5px] text-muted-foreground">One address per line. Add the version with and without www if your site uses both.</p>
                </div>
                <Toggle label="Chat is live on my website" hint="Turn off to hide the widget everywhere without removing the code." checked={enabled} onChange={setEnabled} disabled={!canManage} />
              </div>
            </Section>

            <Section className="md:grid-cols-1" title="Add it to your site" description="Paste this once, just before the closing body tag.">
              {row.widget_snippet ? (
                <div className="space-y-2">
                  <pre className="overflow-x-auto rounded-lg border border-border bg-stone-50 p-3 font-mono text-[12px] leading-relaxed text-stone-700">{row.widget_snippet}</pre>
                  <Button size="sm" variant="outline" onClick={copy}>
                    {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy code"}
                  </Button>
                </div>
              ) : (
                <p className="text-[13px] text-muted-foreground">Save once to generate your embed code.</p>
              )}
            </Section>
          </div>

          <div className="lg:sticky lg:top-6">
            <WidgetPreview config={preview} />
          </div>
        </div>
      )}
    </div>
  )
}
