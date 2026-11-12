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
import { formatDate, formatDuration } from "@/lib/utils";
import { Inbox, Megaphone, Phone, PhoneCall, Radio, Ticket, Users } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";

const chartFallback = () => <Skeleton className="h-full w-full" />;
const CallsAreaChart = dynamic(() => import("@/components/dashboard-charts").then((m) => m.CallsAreaChart), { ssr: false, loading: chartFallback });
const StatusBarChart = dynamic(() => import("@/components/dashboard-charts").then((m) => m.StatusBarChart), { ssr: false, loading: chartFallback });

const SHORTCUTS = [
  { href: "/live", title: "Live floor", detail: "Calls on the line, with the transcript as it happens.", icon: Radio, permission: "calls.read" as const },
  { href: "/inbox", title: "Inbox", detail: "WhatsApp and chat that still need a reply.", icon: Inbox, permission: "conversations.read" as const },
  { href: "/calls", title: "Call history", detail: "Outcomes, talk time, and the recording.", icon: PhoneCall, permission: "calls.read" as const },
  { href: "/tickets", title: "Tickets", detail: "Open work that still needs a person.", icon: Ticket, permission: "tickets.read" as const },
];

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
    if (!rawVolume || rawVolume.length === 0) {
      return [
        { day: "Mon", count: 0 },
        { day: "Tue", count: 0 },
        { day: "Wed", count: 0 },
        { day: "Thu", count: 0 },
        { day: "Fri", count: 0 },
        { day: "Sat", count: 0 },
        { day: "Sun", count: 0 },
      ];
    }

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

  const statusData = React.useMemo(() => {
    if (!callsAnalytics?.by_status || Object.keys(callsAnalytics.by_status).length === 0) {
      return [
        { status: "completed", count: 0 },
        { status: "ringing", count: 0 },
        { status: "no-answer", count: 0 },
        { status: "failed", count: 0 },
      ];
    }
    return Object.entries(callsAnalytics.by_status).map(([status, count]) => ({
      status,
      count,
    }));
  }, [callsAnalytics?.by_status]);

  const num = (n?: number) => (isLoading ? "–" : (n ?? 0).toLocaleString("en-IN"));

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
          { label: "Running campaigns", value: num(overview?.active_campaigns), hint: "Outbound work still dialing", icon: Megaphone },
        ]}
      />

      {shortcuts.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 rounded-2xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                  <Icon className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-medium text-foreground">{item.title}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">{item.detail}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Calls per day</h2>
              <p className="mt-1 text-[12.5px] text-muted-foreground">Volume across the last week.</p>
            </div>
            <span className="text-[12.5px] tabular-nums text-muted-foreground">
              {formatDuration(callsAnalytics?.total_duration_seconds || 0)} talk time
            </span>
          </div>
          <div className="mt-4 h-60 w-full">
            <CallsAreaChart chartData={chartData} />
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Outcomes</h2>
          <p className="mt-1 text-[12.5px] text-muted-foreground">How those calls ended.</p>
          <OutcomeMix byStatus={callsAnalytics?.by_status} />
          <div className="mt-3 h-52 w-full">
            <StatusBarChart statusData={statusData} />
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <FeedCard title="Recent calls" href="/calls" loading={recentCallsQuery.isLoading} empty="No calls yet. They show up here as they happen.">
          {recentCallsQuery.data?.map((call) => (
            <Link key={call.id} href={`/calls/${call.id}`} className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-foreground/[0.03]">
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium tabular-nums">{call.to_number || call.from_number}</p>
                <p className="mt-0.5 text-[12px] capitalize text-stone-400">
                  {call.direction} · {formatDuration(call.duration_seconds || 0)} · {formatDate(call.created_at)}
                </p>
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
                <p className="mt-0.5 text-[12px] capitalize text-stone-400">
                  {ticket.priority} priority · {formatDate(ticket.created_at)}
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

function OutcomeMix({ byStatus }: { byStatus?: Record<string, number> }) {
  const entries = Object.entries(byStatus ?? {}).filter(([, count]) => count > 0);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  if (!total) return null;
  return (
    <div className="mt-4">
      <div className="flex h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]" role="img" aria-label="Share of call outcomes">
        {entries.map(([status, count]) => (
          <span
            key={status}
            className={OUTCOME_TONE[status] ?? "bg-stone-400"}
            style={{ width: `${(count / total) * 100}%` }}
            title={`${status.replace(/[_-]/g, " ")}: ${count}`}
          />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
        {entries.map(([status, count]) => (
          <li key={status} className="inline-flex items-center gap-1.5 text-[11.5px] capitalize text-stone-400">
            <span className={`h-1.5 w-1.5 rounded-full ${OUTCOME_TONE[status] ?? "bg-stone-400"}`} aria-hidden />
            {status.replace(/[_-]/g, " ")}
            <span className="tabular-nums text-stone-500">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeedCard({ title, href, loading, empty, children }: { title: string; href: string; loading: boolean; empty: string; children: React.ReactNode }) {
  const rows = React.Children.toArray(children).flat();
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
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
