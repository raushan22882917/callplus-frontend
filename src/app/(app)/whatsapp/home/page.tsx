"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { CalendarDays, Megaphone, MessageSquare, Users } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { DayBars, figure } from "@/components/marketing/studio"
import { apiGetWhatsAppOverview } from "@/lib/api/whatsapp-studio"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"

function hello(hour: number) {
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

function currentHour() {
  return new Date().getHours()
}

const ACTIONS = [
  { href: "/campaigns?channel=whatsapp", title: "Send broadcast", detail: "Message a list from an approved template.", icon: Megaphone },
  { href: "/workflows", title: "Create automation", detail: "Run a workflow when something happens.", icon: MessageSquare },
  { href: "/whatsapp/contacts", title: "Contacts", detail: "People who have a phone number.", icon: Users },
  { href: "/whatsapp/calendar", title: "Appointments", detail: "See what is booked this month.", icon: CalendarDays },
]

export default function WhatsAppHomePage() {
  const name = useAuthStore((s) => s.currentUser?.full_name?.split(" ")[0] || "")
  const hour = React.useSyncExternalStore(() => () => {}, currentHour, () => -1)
  const overview = useQuery({ queryKey: ["whatsapp-overview"], queryFn: apiGetWhatsAppOverview })
  const data = overview.data
  const title = hour < 0 ? "WhatsApp" : name ? `${hello(hour)}, ${name}` : hello(hour)
  const won = data ? `₹${data.won_inr.toLocaleString("en-IN")}` : "—"

  return (
    <div>
      <PageHeader title={title} description="Chats, broadcasts, leads, and appointments from your WhatsApp number." askAi="Look at my WhatsApp conversations and tell me who needs a reply." />
      {overview.isError && <p className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-[13px] text-muted-foreground">WhatsApp numbers could not be loaded.</p>}
      <StatStrip
        items={[
          { label: "Conversations", value: figure(overview.isLoading, overview.isError, data?.conversations ?? 0), icon: MessageSquare },
          { label: "New leads", value: figure(overview.isLoading, overview.isError, data?.new_leads ?? 0), icon: Users },
          { label: "Qualified leads", value: figure(overview.isLoading, overview.isError, data?.qualified_leads ?? 0), icon: Users },
          { label: "Appointments", value: figure(overview.isLoading, overview.isError, data?.appointments ?? 0), icon: CalendarDays },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)]">
        <DayBars
          title="Messages, last 30 days"
          loading={overview.isLoading}
          emptyText={overview.isError ? "Messages could not be loaded." : "Nothing in the last 30 days."}
          rows={(data?.daily ?? []).map((day) => ({ day: day.day, values: [day.sent, day.replies] }))}
          series={[{ label: `Sent ${data?.messages_sent ?? 0}`, bar: "bg-primary" }, { label: `Replies ${data?.replies ?? 0}`, bar: "bg-stone-400" }]}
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
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-[14px] font-medium text-foreground">Recent conversations</h2>
            <Link href="/inbox?channel=whatsapp" className="text-[13px] font-medium text-primary hover:underline">Open inbox</Link>
          </div>
          {(data?.threads ?? []).length === 0 ? (
            <p className="px-4 pb-4 text-[13px] text-muted-foreground">{overview.isLoading ? "Loading chats…" : "No WhatsApp chats yet."}</p>
          ) : (
            <ul>
              {data?.threads.map((thread) => (
                <li key={thread.conversation_id} className="border-t border-border">
                  <Link href="/inbox?channel=whatsapp" className="flex items-center gap-3 px-4 py-3 hover:bg-foreground/[0.03]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-[13px] font-medium text-primary" aria-hidden>
                      {(thread.customer_name?.trim()[0] || "?").toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-3">
                        <span className="truncate text-[13.5px] font-medium text-foreground">{thread.customer_name || "Unknown"}</span>
                        <span className="shrink-0 text-[12px] text-muted-foreground">{formatDate(thread.at)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">
                        {thread.direction === "inbound" ? "They wrote: " : "You sent: "}
                        {thread.text || "No text"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="text-[14px] font-medium text-foreground">Workspace</h2>
          <dl className="mt-3 divide-y divide-border text-[13px]">
            <div className="flex justify-between gap-3 py-2.5"><dt className="text-muted-foreground">Active workflows</dt><dd className="tabular-nums text-foreground">{figure(overview.isLoading, overview.isError, data?.automations ?? 0)}</dd></div>
            <div className="flex justify-between gap-3 py-2.5"><dt className="text-muted-foreground">WhatsApp numbers</dt><dd className="tabular-nums text-foreground">{figure(overview.isLoading, overview.isError, data?.numbers ?? 0)}</dd></div>
            <div className="flex justify-between gap-3 py-2.5"><dt className="text-muted-foreground">Contacts with a phone</dt><dd className="tabular-nums text-foreground">{figure(overview.isLoading, overview.isError, data?.customers_with_phone ?? 0)}</dd></div>
            <div className="flex justify-between gap-3 py-2.5"><dt className="text-muted-foreground">Won deals, INR</dt><dd className="tabular-nums text-foreground">{figure(overview.isLoading, overview.isError, won)}</dd></div>
          </dl>
          <div className="mt-4 flex gap-4">
            <Link href="/workflows" className="text-[13px] font-medium text-primary hover:underline">Automations</Link>
            <Link href="/whatsapp" className="text-[13px] font-medium text-primary hover:underline">Number</Link>
          </div>
        </section>
      </div>
    </div>
  )
}
