"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { AlertTriangle, ArrowRight, CheckCircle2, Code2, Plug, RefreshCw, Search, SearchX, Sparkles, X } from "lucide-react"
import { PageTitle } from "@/components/app/page-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ExotelConnect } from "@/components/integrations/exotel-connect"
import { WorldProviders } from "@/components/integrations/world-providers"
import { SarvamCard, TwilioCard } from "@/components/integrations/hub/byo-cards"
import { IntegrationCard, timeAgo } from "@/components/integrations/hub/integration-card"
import { EmailSenderCard } from "@/components/integrations/hub/email-sender-card"
import { OAuthProviderCard } from "@/components/integrations/hub/oauth-card"
import { useHubData } from "@/components/integrations/hub/use-hub-data"
import { WhatsAppCard } from "@/components/integrations/hub/whatsapp-card"
import { HUB_CATEGORIES, countByStatus, filterEntries, groupEntries, type HubEntry, type HubFilter } from "@/lib/integrations-hub"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { cn } from "@/lib/utils"

const STATUS_FILTERS: { value: HubFilter["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "connected", label: "Connected" },
  { value: "attention", label: "Needs attention" },
  { value: "available", label: "Not connected" },
]

const START_HERE = [
  { id: "whatsapp", label: "WhatsApp", why: "Answer customers where they already write" },
  { id: "oauth:google", label: "Google Calendar", why: "Let agents book real appointments" },
  { id: "exotel", label: "A phone line", why: "A +91 number your AI agent answers" },
]

function Tile({ label, value, hint, tone, Icon }: { label: string; value: number; hint: string; tone: string; Icon: typeof Plug }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-2xl border border-border bg-card px-3.5 py-3 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:gap-4 sm:px-4 sm:py-3.5">
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", tone)} aria-hidden>
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
      </span>
      <div className="min-w-0">
        <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">{value}</p>
        <p className="mt-1 text-[12px] leading-tight text-muted-foreground">{label}<span className="hidden sm:inline"> · {hint}</span></p>
      </div>
    </div>
  )
}

export default function IntegrationsPage() {
  const hub = useHubData()
  const openAssistantDrawer = useAssistantDrawerStore((s) => s.openDrawer)
  const [filter, setFilter] = useState<HubFilter>({ query: "", category: "all", status: "all" })
  const canManage = hub.oauth.canManage

  const counts = useMemo(() => countByStatus(hub.entries), [hub.entries])
  const shown = useMemo(() => filterEntries(hub.entries, filter), [hub.entries, filter])
  const groups = useMemo(() => groupEntries(shown), [shown])
  const needing = hub.entries.filter((e) => e.status === "attention" || e.status === "unverified")
  const filtering = filter.query.trim() !== "" || filter.category !== "all" || filter.status !== "all"
  const set = (patch: Partial<HubFilter>) => setFilter((f) => ({ ...f, ...patch }))
  const jump = (id: string) => {
    setFilter({ query: "", category: "all", status: "all" })
    setTimeout(() => document.getElementById(`int-${id.replace(":", "-")}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60)
  }

  const card = (entry: HubEntry) => {
    const id = entry.id
    if (id.startsWith("oauth:")) {
      const p = hub.oauth.providers.data?.find((x) => `oauth:${x.provider}` === id)
      return p ? <OAuthProviderCard key={id} p={p} hub={hub.oauth} status={entry.status} verification={hub.healthOf(id)} /> : null
    }
    switch (id) {
      case "twilio":
        return <TwilioCard key={id} integration={hub.integrations.find((i) => i.provider === "twilio")} status={entry.status} verification={hub.healthOf(id)} canManage={canManage} />
      case "exotel":
        return <ExotelConnect key={id} integration={hub.integrations.find((i) => i.provider === "exotel")} status={entry.status} verification={hub.healthOf(id)} />
      case "sarvam":
        return <SarvamCard key={id} integration={hub.integrations.find((i) => i.provider === "sarvam")} mode={hub.modeOf("sarvam")} status={entry.status} verification={hub.healthOf(id)} canManage={canManage} />
      case "email_sender":
        return <EmailSenderCard key={id} integration={hub.integrations.find((i) => i.provider === "email_sender")} status={entry.status} verification={hub.healthOf(id)} canManage={canManage} />
      case "deepgram":
      case "elevenlabs":
      case "llm":
        return <WorldProviders key={id} only={id} statusOf={hub.statusOf} verificationOf={hub.healthOf} />
      case "whatsapp":
        return <WhatsAppCard key={id} accounts={hub.whatsappAccounts} status={entry.status} verification={hub.healthOf(id)} canManage={canManage} />
      case "api":
        return (
          <IntegrationCard
            key={id}
            id="api"
            icon={Code2}
            tint="bg-stone-200 text-stone-700"
            name="API and webhooks"
            tag="Build your own connection"
            status="available"
            statusLabel="Always available"
            actions={
              <Button size="sm" className="text-xs" asChild>
                <Link href="/developers">Open developers <ArrowRight className="h-3 w-3" /></Link>
              </Button>
            }
          >
            <p>Create API keys and signed webhooks to connect Zapier, Make, your own software, or anything that is not on this page.</p>
          </IntegrationCard>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <PageTitle
            title="Integrations"
            description="Connect the phone lines, AI, messaging, email and tools your business uses. Most take under a minute, and nothing is shared until you approve it."
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-stone-500"
            onClick={() => openAssistantDrawer("Look at what we have connected under Integrations and tell me, in simple words, what is missing and what to connect next.")}
          >
            <Sparkles className="h-3.5 w-3.5" /> Ask AI
          </Button>
          <Button variant="outline" size="sm" onClick={() => hub.refetch()} disabled={hub.checking}>
            <RefreshCw className={cn("h-3.5 w-3.5", hub.checking && "animate-spin")} /> Check again
          </Button>
        </div>
      </div>

      <p className="-mt-3 text-[12px] text-muted-foreground" aria-live="polite">
        {hub.checking
          ? "Checking each connection with its provider..."
          : hub.checkedAt
            ? `A service shows Connected only after its provider accepts it. Last checked ${timeAgo(hub.checkedAt)}.`
            : "A service shows Connected only after its provider accepts it."}
      </p>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <Tile label="Connected" value={counts.connected} hint="confirmed by the provider" tone="bg-emerald-100 text-emerald-700" Icon={CheckCircle2} />
        <Tile label="Need attention" value={counts.attention} hint={counts.attention ? "fix or check these" : "all good"} tone={counts.attention ? "bg-amber-100 text-amber-800" : "bg-foreground/[0.06] text-stone-500"} Icon={AlertTriangle} />
        <Tile label="Ready to add" value={counts.available} hint={`of ${counts.total}`} tone="bg-sky-100 text-sky-700" Icon={Plug} />
      </div>

      {needing.length > 0 ? (
        <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-[13px] text-amber-900" role="alert" aria-label="Needs attention">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <span className="font-medium">{needing.length === 1 ? "1 connection needs a look:" : `${needing.length} connections need a look:`}</span>
          {needing.map((e) => (
            <button key={e.id} type="button" onClick={() => jump(e.id)} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[12px] font-medium underline-offset-2 hover:underline">
              {e.name}
            </button>
          ))}
        </section>
      ) : null}

      {counts.connected === 0 && !hub.loading && !filtering ? (
        <section className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-transparent to-transparent p-5" aria-label="Start here">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Start with these three</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Most businesses connect these first. You can add the rest any time.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {START_HERE.map((s) => (
              <button key={s.id} type="button" onClick={() => jump(s.id)} className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition hover:border-primary/50 hover:shadow-[var(--shadow-card-hover)]">
                <span>
                  <span className="block text-[14px] font-semibold text-foreground">{s.label}</span>
                  <span className="block text-[12px] text-muted-foreground">{s.why}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={filter.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Search: WhatsApp, calendar, Hindi, Slack, CRM..."
            aria-label="Search integrations"
            className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-10 text-[14px] text-foreground shadow-[var(--shadow-card)] outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
          />
          {filter.query ? (
            <button type="button" onClick={() => set({ query: "" })} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filter by group" className="flex flex-wrap gap-1.5">
            <Chip active={filter.category === "all"} onClick={() => set({ category: "all" })}>All</Chip>
            {HUB_CATEGORIES.map((c) => (
              <Chip key={c.id} active={filter.category === c.id} onClick={() => set({ category: c.id })}>{c.label}</Chip>
            ))}
          </div>
          <div role="group" aria-label="Filter by state" className="inline-flex rounded-full border border-border bg-foreground/[0.04] p-0.5">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={filter.status === s.value}
                onClick={() => set({ status: s.value })}
                className={cn("rounded-full px-3 py-1 text-[12px] font-medium text-stone-600 transition-colors hover:text-foreground", filter.status === s.value && "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.2)]")}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {hub.loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-14 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground" aria-hidden>
            <SearchX className="h-5 w-5" />
          </span>
          <p className="text-[15px] font-medium text-foreground">Nothing matches that</p>
          <p className="max-w-sm text-[13px] text-muted-foreground">Try a shorter word, or ask the assistant. If the tool is not here, API keys and webhooks can connect it.</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setFilter({ query: "", category: "all", status: "all" })}>Clear filters</Button>
            <Button size="sm" onClick={() => openAssistantDrawer(`I want to connect ${filter.query || "another tool"} to CallPlus. What are my options?`)}>Ask AI</Button>
          </div>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.id} aria-labelledby={`hub-${g.id}`} className="space-y-3">
            <div>
              <h2 id={`hub-${g.id}`} className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">{g.label}</h2>
              <p className="text-[13px] text-muted-foreground">{g.blurb}</p>
            </div>
            <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{g.entries.map(card)}</div>
          </section>
        ))
      )}

      {hub.oauth.dialogs}
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-stone-600 hover:border-[var(--card-hover-border)] hover:text-foreground",
      )}
    >
      {children}
    </button>
  )
}
