"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGetCalls, apiGetCallTranscript } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Radio, Headphones, PhoneForwarded, PhoneIncoming, PhoneOutgoing } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { StatusDot } from "@/components/ui/badge"

import { PageTitle } from "@/components/app/page-header"
// Near-real-time view built on existing endpoints (polling). True live audio
// listen-in / takeover needs a backend stream; those buttons stay disabled
// until docs/backend-requirements.md section 3 is implemented.
const POLL_MS = 3000;

function elapsed(startedAt: string | null): string {
  if (!startedAt) return "--:--";
  const s = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function LiveCallsPage() {
  const tenantId = useAuthStore((s) => s.currentTenant?.id);
  const [selected, setSelected] = useState<string | null>(null);

  const callsQuery = useQuery({
    queryKey: ["live-calls", tenantId],
    queryFn: () => apiGetCalls(50, 0),
    enabled: !!tenantId,
    refetchInterval: POLL_MS,
  });
  const active = (callsQuery.data ?? []).filter(
    (c) => c.status === "in_progress" || c.status === "ringing" || c.status === "queued"
  );
  const current = active.find((c) => c.id === selected) ?? active[0] ?? null;

  const transcriptQuery = useQuery({
    queryKey: ["live-transcript", current?.id],
    queryFn: () => apiGetCallTranscript(current!.id),
    enabled: !!current,
    refetchInterval: POLL_MS,
  });

  const numberOf = (c: { direction: string; from_number: string | null; to_number: string | null }) =>
    c.direction === "inbound" ? c.from_number : c.to_number;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PageTitle title="Live calls" description={<>{active.length === 0 ? "Nothing is on the line. This list refreshes every few seconds." : `${active.length} ${active.length === 1 ? "call is" : "calls are"} in progress, refreshed every ${POLL_MS / 1000}s.`}</>} />
        </div>
        <span className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 text-[12.5px] font-medium text-emerald-700">
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="cp-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="tabular-nums">{active.length}</span> active
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card className="border border-border p-2">
          <div className="flex items-center justify-between px-2 pb-2 pt-1">
            <p className="text-[12px] font-medium text-muted-foreground">On the line</p>
            <Radio className="h-3.5 w-3.5 text-stone-400" strokeWidth={1.7} />
          </div>
          {callsQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner className="h-5 w-5 animate-spin text-stone-400" />
            </div>
          ) : active.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-12 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-foreground/[0.04] text-stone-400">
                <Radio className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <p className="mt-3 text-[13.5px] font-medium text-foreground">The floor is quiet</p>
              <p className="mt-1 max-w-[22ch] text-[12.5px] leading-relaxed text-muted-foreground">New calls show up here as soon as they ring.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {active.map((c) => {
                const selectedNow = current?.id === c.id;
                const Dir = c.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c.id)}
                    aria-pressed={selectedNow}
                    className={`w-full rounded-xl px-3 py-3 text-left transition-colors ${
                      selectedNow ? "bg-primary/12 shadow-[inset_2px_0_0_0_var(--primary)]" : "hover:bg-foreground/[0.04]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <Dir className="h-3.5 w-3.5 shrink-0 text-stone-400" strokeWidth={1.8} />
                        <span className="truncate font-mono text-[13px] font-medium text-foreground">{numberOf(c) || "Unknown number"}</span>
                      </span>
                      <span className="font-mono text-[12px] tabular-nums text-stone-400">{elapsed(c.started_at)}</span>
                    </div>
                    <div className="mt-1.5 pl-5">
                      <StatusDot status={c.status} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="flex min-h-[480px] flex-col border border-border">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">Transcript</p>
              <p className="mt-0.5 truncate text-[14px] font-medium text-foreground">
                {current ? numberOf(current) || "Live call" : "Select a call"}
              </p>
              {current ? (
                <p className="mt-0.5 text-[12px] capitalize text-muted-foreground">
                  {current.direction} · {elapsed(current.started_at)}
                </p>
              ) : (
                <p className="mt-0.5 text-[12px] text-muted-foreground">The turns appear here as the call is spoken.</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled title="Needs a backend audio stream">
                <Headphones className="h-3.5 w-3.5" /> Listen in
              </Button>
              <Button size="sm" variant="outline" disabled title="Needs backend takeover support">
                <PhoneForwarded className="h-3.5 w-3.5" /> Take over
              </Button>
            </div>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {(transcriptQuery.data ?? []).map((m, i) => (
              <div key={m.id ?? i} className={`flex ${m.role === "assistant" ? "justify-start" : "justify-end"}`}>
                <div className="max-w-[78%]">
                  <p className={`mb-1 text-[11px] font-medium ${m.role === "assistant" ? "text-stone-400" : "text-right text-primary/80"}`}>
                    {m.role === "assistant" ? "Agent" : "Caller"}
                  </p>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      m.role === "assistant"
                        ? "rounded-bl-md bg-foreground/[0.05] text-foreground"
                        : "rounded-br-md bg-primary text-white"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              </div>
            ))}
            {current && !transcriptQuery.isLoading && (transcriptQuery.data ?? []).length === 0 && (
              <p className="text-[13px] text-muted-foreground">Waiting for the first turn.</p>
            )}
            {!current && !callsQuery.isLoading && (
              <p className="text-[13px] text-muted-foreground">Pick a call on the left to follow it.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
