"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ear, MessageSquareQuote, Mic, PhoneForwarded } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { SupervisorMode, apiGetLiveBoard, apiSupervisor, apiTakeOver } from "@/lib/api/workspace";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HandoffPanel } from "@/components/workspace/handoff-panel";
import {
  EmptyNote,
  HandlerBadge,
  SentimentBadge,
  StatusBadge,
  WorkspaceTabs,
  formatElapsed,
} from "@/components/workspace/common";
import { PageTitle } from "@/components/app/page-header"

const POLL_MS = 3000;

function Stat({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Card className="border border-border p-4">
      <div className="text-[11px] text-stone-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${tone ?? "text-stone-900"}`}>{value}</div>
    </Card>
  );
}

export default function SupervisorPage() {
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const canControl = hasPermission("calls.manage");
  const [selected, setSelected] = useState<string | null>(null);

  const board = useQuery({
    queryKey: ["workspace", "live", currentTenant?.id],
    queryFn: apiGetLiveBoard,
    enabled: !!currentTenant?.id,
    refetchInterval: POLL_MS,
  });

  const join = useMutation({
    mutationFn: (v: { id: string; mode: SupervisorMode }) => apiSupervisor(v.id, v.mode),
    onSuccess: (res) => toast.success(res.detail ?? "Calling you now"),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not join the call")),
  });
  const takeOver = useMutation({
    mutationFn: (id: string) => apiTakeOver(id),
    onSuccess: (res) => {
      toast.success(res.detail ?? "Call taken over");
      qc.invalidateQueries({ queryKey: ["workspace"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not take over")),
  });

  const data = board.data;
  const selectedCall = data?.calls.find((c) => c.id === selected) ?? null;

  return (
    <div className="space-y-5">
      <div className="min-w-0 flex-1">
        <PageTitle title="Supervisor board" description={<>Live calls, refreshed every {POLL_MS / 1000}s. Listen, whisper and barge ring your own phone into the call and need the call to be human-handled; take over an AI call first.</>} />
      </div>

      <WorkspaceTabs />

      {board.isError ? (
        <p className="text-xs text-red-500">{getApiErrorMessage(board.error, "Could not load the live board")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            <Stat label="Live calls" value={data?.calls.length ?? 0} />
            <Stat label="With AI" value={data?.ai_count ?? 0} />
            <Stat label="With a human" value={data?.human_count ?? 0} />
            <Stat label="Waiting" value={data?.waiting_count ?? 0} tone={data?.waiting_count ? "text-amber-500" : undefined} />
            <Stat label="Agents available" value={data?.agents_by_status.available ?? 0} />
            <Stat label="SLA breaches" value={data?.sla_breaches.length ?? 0} tone={data?.sla_breaches.length ? "text-red-500" : undefined} />
          </div>

          <Card className="border border-border">
            {board.isLoading ? (
              <div className="flex justify-center py-10"><Spinner className="h-5 w-5 animate-spin text-stone-400" /></div>
            ) : data && data.calls.length === 0 ? (
              <EmptyNote>No live calls.</EmptyNote>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="px-3 py-2 font-medium">Caller</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium">Handler</th>
                      <th className="px-3 py-2 font-medium">Sentiment</th>
                      <th className="px-3 py-2 font-medium">Duration</th>
                      <th className="px-3 py-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.calls.map((c) => (
                      <tr
                        key={c.id}
                        className={`border-b border-stone-100 last:border-0 ${selected === c.id ? "bg-stone-50" : ""}`}
                      >
                        <td className="px-3 py-2">
                          <button className="text-left font-medium text-stone-900 hover:underline" onClick={() => setSelected(selected === c.id ? null : c.id)}>
                            {c.customer_name ?? c.from_number ?? "Unknown"}
                          </button>
                          {c.intent && <div className="text-stone-500">{c.intent}</div>}
                        </td>
                        <td className="px-3 py-2 capitalize">{c.waiting ? "waiting" : c.status.replace("_", " ")}</td>
                        <td className="px-3 py-2"><HandlerBadge handler={c.handler} name={c.handler_name} /></td>
                        <td className="px-3 py-2"><SentimentBadge sentiment={c.sentiment} /></td>
                        <td className="px-3 py-2 font-mono">{formatElapsed(c.seconds_elapsed)}</td>
                        <td className="px-3 py-2">
                          <div className="flex justify-end gap-1.5">
                            {(["listen", "whisper", "barge"] as SupervisorMode[]).map((mode) => (
                              <Button
                                key={mode}
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11px] capitalize"
                                disabled={!canControl || c.handler !== "human" || join.isPending}
                                title={c.handler !== "human" ? "Take over the AI call first" : `Ring your phone to ${mode}`}
                                onClick={() => join.mutate({ id: c.id, mode })}
                              >
                                {mode === "listen" ? <Ear className="mr-1 h-3 w-3" /> : mode === "whisper" ? <MessageSquareQuote className="mr-1 h-3 w-3" /> : <Mic className="mr-1 h-3 w-3" />}
                                {mode}
                              </Button>
                            ))}
                            <Button
                              size="sm"
                              className="h-7 text-[11px]"
                              disabled={!canControl || c.handler === "human" || takeOver.isPending}
                              onClick={() => takeOver.mutate(c.id)}
                            >
                              <PhoneForwarded className="mr-1 h-3 w-3" /> Take over
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {selectedCall && (
            <Card className="border border-border">
              <HandoffPanel callId={selectedCall.id} canSummarize={hasPermission("conversations.manage")} />
            </Card>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="border border-border p-4">
              <h2 className="mb-2 text-sm font-semibold text-stone-900">Agents</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                {(["available", "busy", "away", "offline"] as const).map((s) => (
                  <span key={s} className="flex items-center gap-1.5">
                    <StatusBadge status={s} /> {data?.agents_by_status[s] ?? 0}
                  </span>
                ))}
              </div>
            </Card>
            <Card className="border border-border p-4">
              <h2 className="mb-1 text-sm font-semibold text-stone-900">Tickets past SLA</h2>
              <p className="mb-2 text-[11px] text-stone-500">
                Open tickets older than their priority limit (
                {Object.entries(data?.sla_policy_hours ?? {}).map(([k, v]) => `${k} ${v}h`).join(", ")}).
              </p>
              {data && data.sla_breaches.length === 0 ? (
                <p className="text-xs text-stone-500">None.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {data?.sla_breaches.map((b) => (
                    <li key={b.ticket_id} className="flex justify-between gap-2">
                      <span className="truncate">{b.subject}</span>
                      <span className="shrink-0 capitalize text-red-500">{b.priority} · {b.age_hours}h</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
