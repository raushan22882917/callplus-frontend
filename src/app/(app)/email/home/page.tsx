"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { CalendarDays, Inbox, Megaphone, Users } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { StatusDot } from "@/components/ui/badge"
import { DayBars, figure } from "@/components/marketing/studio"
import { apiGetEmailOverview } from "@/lib/api/email-studio"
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
  { href: "/workflows", title: "Automations", detail: "Run a workflow when something happens.", icon: Inbox },
  { href: "/email/audience", title: "Contacts", detail: "People who have an email address.", icon: Users },
  { href: "/email/calendar", title: "Calendar", detail: "See which campaigns have a send time.", icon: CalendarDays },
]

export default function EmailHomePage() {
  const name = useAuthStore((s) => s.currentUser?.full_name?.split(" ")[0] || "")
  const hour = React.useSyncExternalStore(() => () => {}, currentHour, () => -1)
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const data = overview.data
  const sent = (data?.contacts_by_status.sent ?? 0) + (data?.contacts_by_status.completed ?? 0)
  const failed = data?.contacts_by_status.failed ?? 0
  const upcoming = (data?.campaigns ?? []).filter((campaign) => campaign.scheduled_at).slice(0, 5)
  const title = hour < 0 ? "Email" : name ? `${hello(hour)}, ${name}` : hello(hour)

  return (
    <div>
      <PageHeader title={title} description="Campaigns, sends, and the people you can email." askAi="Look at my email campaigns and tell me what to send next." />
      {overview.isError && <p className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground">Email numbers could not be loaded.</p>}
      <StatStrip
        items={[
          { label: "Emails sent", value: figure(overview.isLoading, overview.isError, sent), icon: Megaphone },
          { label: "Failed", value: figure(overview.isLoading, overview.isError, failed), icon: Inbox },
          { label: "Campaigns", value: figure(overview.isLoading, overview.isError, data?.campaigns.length ?? 0), icon: CalendarDays },
          { label: "With an email", value: figure(overview.isLoading, overview.isError, data?.customers_with_email ?? 0), icon: Users },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
        <DayBars
          title="Sends, last 30 days"
          loading={overview.isLoading}
          emptyText={overview.isError ? "Sends could not be loaded." : "Nothing in the last 30 days."}
          rows={(data?.daily_sends ?? []).map((day) => ({ day: day.day, values: [day.count] }))}
          series={[{ label: "Sent", bar: "bg-primary" }]}
        />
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
        <section className="rounded-2xl border border-border bg-card lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="text-[14px] font-medium text-foreground">Scheduled campaigns</h2>
            <Link href="/email/calendar" className="text-[13px] font-medium text-primary hover:underline">Calendar</Link>
          </div>
          {overview.isError ? (
            <p className="px-4 py-8 text-[13px] text-muted-foreground">Scheduled campaigns could not be loaded.</p>
          ) : upcoming.length === 0 ? (
            overview.isLoading ? <p className="px-4 py-8 text-[13px] text-muted-foreground">Loading campaigns…</p> : <EmptyNotice title="Nothing is scheduled" hint="Create a campaign and pick a time to send it." className="py-8" />
          ) : (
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
          )}
        </section>
      </div>
    </div>
  )
}
