"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { CalendarDays, Megaphone, MailOpen, MousePointerClick, Users, Sparkles } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { StatusDot } from "@/components/ui/badge"
import { AutopilotSummary } from "@/components/email/autopilot-card"
import { formatSlot } from "@/components/email/email-assistant"
import { SendTimeHeatmap } from "@/components/email/send-time-heatmap"
import { DayBars, figure } from "@/components/marketing/studio"
import { apiGetEmailOverview, apiGetSendTimes, percent } from "@/lib/api/email-studio"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"

import { EmptyNotice } from "@/components/app/empty-state"

function hello(hour: number) {
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function currentHour() {
  return new Date().getHours()
}

const ACTIONS = [
  { href: "/campaigns?channel=email", title: "New campaign", detail: "Write one message and choose who receives it.", icon: Megaphone },
  { href: "/email/autopilot", title: "Autopilot", detail: "Let the AI write and time a weekly email.", icon: Sparkles },
  { href: "/email/audience", title: "Contacts", detail: "People who have an email address.", icon: Users },
  { href: "/email/calendar", title: "Calendar", detail: "See which campaigns have a send time.", icon: CalendarDays },
]

export default function EmailHomePage() {
  const name = useAuthStore((s) => s.currentUser?.full_name?.split(" ")[0] || "")
  const hour = React.useSyncExternalStore(() => () => {}, currentHour, () => -1)
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const times = useQuery({ queryKey: ["email-send-times"], queryFn: apiGetSendTimes, staleTime: 5 * 60_000 })
  const data = overview.data
  const sent = (data?.contacts_by_status.sent ?? 0) + (data?.contacts_by_status.completed ?? 0)
  const basis = data?.delivered_basis ?? 0
  const recent = (data?.campaigns ?? []).filter((campaign) => campaign.sent > 0).slice(0, 5)
  const upcoming = (data?.campaigns ?? []).filter((campaign) => campaign.scheduled_at && ["scheduled", "draft"].includes(campaign.status)).slice(0, 5)
  const title = hour < 0 ? "Email" : name ? `${hello(hour)}, ${name}` : hello(hour)

  return (
    <div>
      <PageHeader title={title} description="Campaigns, how they did, and when to send the next one." askAi="Look at my email campaigns and tell me what to send next." />
      {overview.isError && <p className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground">Email numbers could not be loaded.</p>}
      <StatStrip
        items={[
          { label: "Emails sent", value: figure(overview.isLoading, overview.isError, sent), icon: Megaphone, hint: data && data.contacts_by_status.failed ? `${data.contacts_by_status.failed} failed` : undefined },
          { label: "Open rate", value: figure(overview.isLoading, overview.isError, percent(data?.opens ?? 0, basis)), icon: MailOpen, hint: data ? `${data.opens} people opened` : undefined },
          { label: "Click rate", value: figure(overview.isLoading, overview.isError, percent(data?.clicks ?? 0, basis)), icon: MousePointerClick, hint: data ? `${data.clicks} people clicked` : undefined },
          { label: "Can be emailed", value: figure(overview.isLoading, overview.isError, data?.customers_with_email ?? 0), icon: Users },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
        <div className="min-w-0 space-y-4">
          <DayBars
            title="Sends, last 30 days"
            loading={overview.isLoading}
            emptyText={overview.isError ? "Sends could not be loaded." : "Nothing in the last 30 days."}
            rows={(data?.daily_sends ?? []).map((day) => ({ day: day.day, values: [day.count] }))}
            series={[{ label: "Sent", bar: "bg-primary" }]}
          />
          <section className="rounded-2xl border border-border bg-card p-4" aria-label="Best time to send">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[14px] font-medium text-foreground">Best time to send</h2>
              {times.data && times.data.slots[0] && <p className="text-[13px] text-foreground"><span className="text-muted-foreground">Next best: </span>{formatSlot(times.data.slots[0].at)}</p>}
            </div>
            {times.isLoading ? (
              <p className="mt-4 text-[13px] text-muted-foreground">Finding the best times…</p>
            ) : times.isError || !times.data ? (
              <p className="mt-4 text-[13px] text-muted-foreground">Send times could not be loaded.</p>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-[12.5px] text-muted-foreground">{times.data.slots[0]?.reason}</p>
                <SendTimeHeatmap grid={times.data.heatmap} timezone={times.data.timezone} empty={times.data.events === 0} />
              </div>
            )}
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <AutopilotSummary />
          <section className="rounded-2xl border border-border bg-card p-3">
            <h2 className="px-1 pb-2 text-[14px] font-medium text-foreground">Quick actions</h2>
            <div className="grid grid-cols-2 gap-2">
              {ACTIONS.map((action) => {
                const Icon = action.icon
                return (
                  <Link key={action.href} href={action.href} className="min-h-24 rounded-xl border border-border px-3 py-3 hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
                      <Icon className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <span className="mt-2 block text-[13px] font-medium text-foreground">{action.title}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">{action.detail}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        </div>
        <section className="rounded-2xl border border-border bg-card lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-[14px] font-medium text-foreground">Recent campaigns</h2>
            <Link href="/email/analytics" className="text-[13px] font-medium text-primary hover:underline">All reports</Link>
          </div>
          {overview.isError ? (
            <p className="px-4 py-8 text-[13px] text-muted-foreground">Campaigns could not be loaded.</p>
          ) : recent.length === 0 ? (
            overview.isLoading ? <p className="px-4 py-8 text-[13px] text-muted-foreground">Loading campaigns…</p> : <EmptyNotice title="No emails sent yet" hint="Send a campaign and its opens and clicks show up here." className="py-8" />
          ) : (
            <ul>
              {recent.map((campaign) => (
                <li key={campaign.id} className="border-b border-border last:border-b-0">
                  <Link href={`/campaigns/${campaign.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-foreground/[0.03]">
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block truncate text-[13.5px] font-medium text-foreground">{campaign.name}</span>
                      <span className="block text-[12.5px] text-muted-foreground">{campaign.sent} sent</span>
                    </span>
                    <span className="text-[12.5px] tabular-nums text-muted-foreground"><span className="text-foreground">{percent(campaign.opened, campaign.sent)}</span> opened</span>
                    <span className="text-[12.5px] tabular-nums text-muted-foreground"><span className="text-foreground">{percent(campaign.clicked, campaign.sent)}</span> clicked</span>
                    <StatusDot status={campaign.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        {upcoming.length > 0 && (
          <section className="rounded-2xl border border-border bg-card lg:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <h2 className="text-[14px] font-medium text-foreground">Scheduled campaigns</h2>
              <Link href="/email/calendar" className="text-[13px] font-medium text-primary hover:underline">Calendar</Link>
            </div>
            <ul>
              {upcoming.map((campaign) => (
                <li key={campaign.id} className="border-b border-border last:border-b-0">
                  <Link href={`/campaigns/${campaign.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-foreground/[0.03]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-foreground">{campaign.name}</span>
                      <span className="block text-[12.5px] text-muted-foreground">{formatDate(campaign.scheduled_at)}</span>
                    </span>
                    <span className="text-[12.5px] tabular-nums text-muted-foreground">{campaign.pending + campaign.sent + campaign.failed} people</span>
                    <StatusDot status={campaign.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
