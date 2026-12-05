"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  apiGetAnalyticsOverview,
  apiGetAnalyticsCalls,
  apiGetCalls,
  apiGetTickets,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusDot } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
import { StatStrip } from "@/components/app/stat-strip";
import { apiGetLiveBoard } from "@/lib/api/workspace";
import { formatDate, formatDuration } from "@/lib/utils";
import { ArrowUpRight, Inbox, Megaphone, Phone, PhoneCall, PhoneIncoming, PhoneOutgoing, Radio, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { trackPointer } from "@/components/aceternity";
import dynamic from "next/dynamic";

const chartFallback = () => <Skeleton className="h-full w-full" />;
const CallsAreaChart = dynamic(() => import("@/components/dashboard-charts").then((m) => m.CallsAreaChart), { ssr: false, loading: chartFallback });

const SHORTCUTS = [
  { id: "live", href: "/live", title: "Live floor", detail: "Calls on the line right now", icon: Radio, permission: "calls.read" as const },
  { id: "inbox", href: "/inbox", title: "Inbox", detail: "WhatsApp and chat to reply to", icon: Inbox, permission: "conversations.read" as const },
  { id: "calls", href: "/calls", title: "Call history", detail: "Outcomes and recordings", icon: PhoneCall, permission: "calls.read" as const },
  { id: "tickets", href: "/tickets", title: "Tickets", detail: "Work that needs a person", icon: Ticket, permission: "tickets.read" as const },
];

/** Talk time reads in hours once it passes one: "13h 32m", not "812m 0s". */
function talkTime(seconds: number): string {
  if (seconds < 3600) return formatDuration(seconds);
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return mins ? `${hours.toLocaleString("en-IN")}h ${mins}m` : `${hours.toLocaleString("en-IN")}h`;
}

/** "12 min ago" for today's rows; the plain date once it is older than a day. */
function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (isNaN(then)) return formatDate(iso);
  const mins = Math.floor((Date.now() - then) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.floor(mins / 60)} hr ago`;
  return formatDate(iso);
}

const OUTCOME_TONE: Record<string, string> = {
  completed: "bg-emerald-400",
  ringing: "bg-sky-400",
  in_progress: "bg-sky-400",
  queued: "bg-amber-400",
  "no-answer": "bg-amber-400",
  no_answer: "bg-amber-400",
  failed: "bg-red-400",
};

export default function DashboardPage() {
  const { currentTenant, hasPermission } = useAuthStore();
  const shortcuts = SHORTCUTS.filter((item) => hasPermission(item.permission));

  const overviewQuery = useQuery({
    queryKey: ["analytics", "overview", currentTenant?.id],
    queryFn: apiGetAnalyticsOverview,
    enabled: !!currentTenant?.id,
  });

  const callsAnalyticsQuery = useQuery({
    queryKey: ["analytics", "calls", currentTenant?.id],
    queryFn: () => apiGetAnalyticsCalls(),
    enabled: !!currentTenant?.id,
  });

  const recentCallsQuery = useQuery({
    queryKey: ["calls", "recent", currentTenant?.id],
    queryFn: () => apiGetCalls(5, 0),
    enabled: !!currentTenant?.id,
  });

  const recentTicketsQuery = useQuery({
    queryKey: ["tickets", "recent", currentTenant?.id],
    queryFn: () => apiGetTickets(5, 0),
    enabled: !!currentTenant?.id,
  });

  // Same key as the header's live pill, so the two share one request.
  const liveQuery = useQuery({
    queryKey: ["workspace", "live", "header"],
    queryFn: apiGetLiveBoard,
    enabled: !!currentTenant?.id && hasPermission("calls.read"),
    refetchInterval: 15_000,
    retry: false,
    staleTime: 10_000,
  });
  const liveNow = liveQuery.data ? liveQuery.data.ai_count + liveQuery.data.human_count + liveQuery.data.waiting_count : null;

  const isLoading = overviewQuery.isLoading || callsAnalyticsQuery.isLoading;

  const overview = overviewQuery.data;
  const callsAnalytics = callsAnalyticsQuery.data;

  const handleRefresh = () => {
    overviewQuery.refetch();
    callsAnalyticsQuery.refetch();
    recentCallsQuery.refetch();
    recentTicketsQuery.refetch();
  };

  // Ensure continuous 7-day window so AreaChart renders a smooth continuous gradient curve
  const chartData = React.useMemo(() => {
    const rawVolume = callsAnalytics?.daily_volume;
    if (!rawVolume || rawVolume.length === 0) return [];

    if (rawVolume.length < 7) {
      const volumeMap = new Map<string, number>();
      rawVolume.forEach((item) => {
        volumeMap.set(item.day, item.count);
      });

      const lastDayStr = rawVolume[rawVolume.length - 1].day;
      const refDate = new Date(lastDayStr);
      const isValid = !isNaN(refDate.getTime());

      if (isValid) {
        const days: Array<{ day: string; count: number }> = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(refDate);
          d.setDate(d.getDate() - i);
          const iso = d.toISOString().split("T")[0];
          const formatted = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          days.push({
            day: formatted,
            count: volumeMap.get(iso) ?? 0,
          });
        }
        return days;
      }
    }

    return rawVolume.map((item) => {
      const d = new Date(item.day);
      const formatted = !isNaN(d.getTime())
        ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : item.day;
      return { day: formatted, count: item.count };
    });
  }, [callsAnalytics?.daily_volume]);

  const num = (n?: number) => (isLoading ? "–" : (n ?? 0).toLocaleString("en-IN"));
  const hasVolume = chartData.some((d) => d.count > 0);
  const weekTotal = chartData.reduce((sum, d) => sum + d.count, 0);
  const figures: Record<string, string | null> = {
    live: liveNow === null ? null : liveNow === 0 ? "Nobody on the line" : `${liveNow} on the line now`,
    tickets: overview ? (overview.open_tickets ? `${overview.open_tickets.toLocaleString("en-IN")} open` : "Nothing open") : null,
  };

  return (
    <div>
      <PageHeader
        title="Overview"
        description={<>What your agents handled for {currentTenant?.name || "your workspace"}.</>}
        askAi="Summarise how my calls and tickets are doing this week"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Refresh
            </Button>
            <Button size="sm" asChild>
              <Link href="/calls">Place a call</Link>
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Calls", value: num(overview?.calls_total), hint: `${(overview?.calls_last_30_days ?? 0).toLocaleString("en-IN")} in the last 30 days`, icon: Phone },
          { label: "Customers", value: num(overview?.customers_count), hint: "People your agents already know", icon: Users },
          { label: "Open tickets", value: num(overview?.open_tickets), hint: `of ${(overview?.tickets_total ?? 0).toLocaleString("en-IN")} in total`, icon: Ticket },
          { label: "Campaigns", value: num(overview?.active_campaigns), hint: "Running now, still dialing", icon: Megaphone },
        ]}
      />

      {shortcuts.length > 0 && (
        <nav aria-label="Shortcuts" className="mb-6 grid grid-cols-1 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4">
          {shortcuts.map((item, i) => {
            const Icon = item.icon;
            const figure = figures[item.id];
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/70 sm:border-border ${i % 2 === 1 ? "sm:border-l" : ""} ${i >= 2 ? "sm:max-xl:border-t" : ""} ${i > 0 ? "xl:border-l" : ""}`}
              >
                <Icon className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.7} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium text-foreground">{item.title}</span>
                  <span className={`block truncate text-[12.5px] ${figure ? "tabular-nums text-stone-600" : "text-muted-foreground"}`}>{figure ?? item.detail}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none" strokeWidth={1.8} aria-hidden />
              </Link>
            );
          })}
        </nav>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section onPointerMove={trackPointer} className="acet-glow rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Calls per day</h2>
              <p className="mt-1 text-[12.5px] text-muted-foreground">Volume across the last week.</p>
            </div>
            {hasVolume && (
              <span className="whitespace-nowrap text-[12.5px] tabular-nums text-muted-foreground">
                <span className="font-medium text-foreground">{weekTotal.toLocaleString("en-IN")}</span> calls · {talkTime(callsAnalytics?.total_duration_seconds || 0)} talk time
              </span>
            )}
          </div>
          <div className="mt-4 h-60 w-full">
            {callsAnalyticsQuery.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : hasVolume ? (
              <CallsAreaChart chartData={chartData} />
            ) : (
              <div className="grid h-full place-items-center rounded-xl border border-dashed border-border px-6 text-center">
                <div>
                  <p className="text-[13.5px] font-medium text-foreground">No calls in the last week</p>
                  <p className="mx-auto mt-1 max-w-[36ch] text-[12.5px] leading-relaxed text-muted-foreground">Daily volume appears here after the first call. Place one to try your agent.</p>
                </div>
              </div>
            )}
          </div>
        </section>
        <section onPointerMove={trackPointer} className="acet-glow rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Outcomes</h2>
          <p className="mt-1 text-[12.5px] text-muted-foreground">How those calls ended.</p>
          <OutcomeMix byStatus={callsAnalytics?.by_status} loading={callsAnalyticsQuery.isLoading} />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <FeedCard title="Recent calls" href="/calls" loading={recentCallsQuery.isLoading} empty="No calls yet. They show up here as they happen.">
          {recentCallsQuery.data?.map((call) => (
            <Link key={call.id} href={`/calls/${call.id}`} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-foreground/[0.03]">
              <div className="flex min-w-0 items-center gap-3">
                {call.direction === "inbound" ? (
                  <PhoneIncoming className="h-4 w-4 shrink-0 text-stone-400" strokeWidth={1.7} aria-hidden />
                ) : (
                  <PhoneOutgoing className="h-4 w-4 shrink-0 text-stone-400" strokeWidth={1.7} aria-hidden />
                )}
                <div className="min-w-0">
                  {/* The other party: who called in, or who we called. */}
                  <p className="truncate text-[13.5px] font-medium tabular-nums">{(call.direction === "inbound" ? call.from_number : call.to_number) || call.to_number || call.from_number}</p>
                  <p className="mt-0.5 truncate text-[12px] text-stone-400">
                    <span className="capitalize">{call.direction}</span> · {formatDuration(call.duration_seconds || 0)} · <time dateTime={call.created_at} title={formatDate(call.created_at)}>{timeAgo(call.created_at)}</time>
                  </p>
                </div>
              </div>
              <StatusDot status={call.status} />
            </Link>
          ))}
        </FeedCard>

        <FeedCard title="Recent tickets" href="/tickets" loading={recentTicketsQuery.isLoading} empty="Nothing waiting on you.">
          {recentTicketsQuery.data?.map((ticket) => (
            <Link key={ticket.id} href={`/tickets/${ticket.id}`} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-foreground/[0.03]">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{ticket.subject}</p>
                <p className="mt-0.5 truncate text-[12px] text-stone-400">
                  <span className="capitalize">{ticket.priority}</span> priority · <time dateTime={ticket.created_at} title={formatDate(ticket.created_at)}>{timeAgo(ticket.created_at)}</time>
                </p>
              </div>
              <StatusDot status={ticket.status} />
            </Link>
          ))}
        </FeedCard>
      </div>
    </div>
  );
}

/** How the calls ended, biggest first: one row each with its share. Says the same thing once. */
function OutcomeMix({ byStatus, loading }: { byStatus?: Record<string, number>; loading: boolean }) {
  if (loading) {
    return (
      <div className="mt-5 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  const entries = Object.entries(byStatus ?? {})
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (!total) {
    return <p className="mt-5 rounded-xl border border-dashed border-border px-4 py-10 text-center text-[13px] text-muted-foreground">Outcomes show up once calls finish.</p>;
  }
  return (
    <ul className="mt-5 space-y-3.5">
      {entries.map(([status, count]) => {
        const share = (count / total) * 100;
        const label = status.replace(/[_-]/g, " ");
        return (
          <li key={status}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="inline-flex min-w-0 items-center gap-2 capitalize text-foreground">
                <span className={`h-2 w-2 shrink-0 rounded-full ${OUTCOME_TONE[status] ?? "bg-stone-400"}`} aria-hidden />
                <span className="truncate">{label}</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                <span className="font-medium text-foreground">{count.toLocaleString("en-IN")}</span> · {share < 1 ? "<1" : Math.round(share)}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]" aria-hidden>
              <div className={`h-full rounded-full ${OUTCOME_TONE[status] ?? "bg-stone-400"}`} style={{ width: `${Math.max(share, 1.5)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function FeedCard({ title, href, loading, empty, children }: { title: string; href: string; loading: boolean; empty: string; children: React.ReactNode }) {
  const rows = React.Children.toArray(children).flat();
  return (
    <section onPointerMove={trackPointer} className="acet-glow overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">{title}</h2>
        <Link href={href} className="text-[12.5px] text-muted-foreground hover:text-foreground">
          View all
        </Link>
      </div>
      {loading ? (
        <div className="space-y-3 p-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : rows.length ? (
        <div className="divide-y divide-border">{rows}</div>
      ) : (
        <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}
