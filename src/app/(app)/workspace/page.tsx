"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import { AGENT_STATUSES, AgentStatus, apiGetLiveBoard, apiGetMyProfile, apiSetMyStatus } from "@/lib/api/workspace";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ControlsBar } from "@/components/workspace/controls-bar";
import { HandoffPanel } from "@/components/workspace/handoff-panel";
import { EmptyNote, HandlerBadge, SentimentBadge, WorkspaceTabs, formatElapsed, selectClass } from "@/components/workspace/common";

const POLL_MS = 4000;

export default function WorkspaceConsolePage() {
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const tenantId = currentTenant?.id;
  const canAct = hasPermission("conversations.manage");
  const [selected, setSelected] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);

  const profile = useQuery({ queryKey: ["workspace", "me", tenantId], queryFn: apiGetMyProfile, enabled: !!tenantId });
  const board = useQuery({
    queryKey: ["workspace", "live", tenantId],
    queryFn: apiGetLiveBoard,
    enabled: !!tenantId,
    refetchInterval: POLL_MS,
  });

  const setStatus = useMutation({
    mutationFn: (v: { status: AgentStatus; phone?: string }) => apiSetMyStatus(v.status, v.phone),
    onSuccess: (data) => {
      qc.setQueryData(["workspace", "me", tenantId], data);
      setPhoneDraft(null);
      toast.success(`You are ${data.status}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not change status")),
  });

  const me = profile.data;
  const calls = board.data?.calls ?? [];
  const mineFirst = [...calls].sort(
    (a, b) => Number(b.handler_user_id === me?.user_id) - Number(a.handler_user_id === me?.user_id)
  );
  const current = mineFirst.find((c) => c.id === selected) ?? mineFirst[0] ?? null;
  const phone = phoneDraft ?? me?.phone_number ?? "";

  return (
    <div>
      <PageHeader
        title="Agent console"
        description="Your live calls, with everything the AI agent learned before handing over."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <label htmlFor="agent-phone" className="text-[12px] text-muted-foreground">Phone that rings for you</label>
              <Input
                id="agent-phone"
                className="w-44"
                placeholder="+919876543210"
                value={phone}
                disabled={!canAct}
                onChange={(e) => setPhoneDraft(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="agent-status" className="text-[12px] text-muted-foreground">Your status</label>
              <select
                id="agent-status"
                className={`${selectClass} w-36`}
                disabled={!canAct || !me || setStatus.isPending}
                value={me?.status ?? "offline"}
                onChange={(e) => setStatus.mutate({ status: e.target.value as AgentStatus, phone: phoneDraft ?? undefined })}
              >
                {AGENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            {phoneDraft !== null && phoneDraft !== (me?.phone_number ?? "") && (
              <Button size="sm" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: me?.status ?? "offline", phone: phoneDraft })}>
                Save phone
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-5"><WorkspaceTabs /></div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <section className="rounded-lg border border-border bg-card p-1.5">
          {board.isLoading ? (
            <div className="flex justify-center py-10"><Spinner className="h-5 w-5 animate-spin text-stone-400" /></div>
          ) : board.isError ? (
            <p className="p-4 text-[13px] text-red-700">{getApiErrorMessage(board.error, "Could not load calls")}</p>
          ) : mineFirst.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">No live calls right now. New ones appear here as they come in.</p>
          ) : (
            mineFirst.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelected(c.id)}
                aria-pressed={current?.id === c.id}
                className={`w-full rounded-md p-3 text-left text-[13px] transition-colors ${
                  current?.id === c.id ? "bg-stone-100" : "hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-stone-900">{c.customer_name ?? c.from_number ?? "Unknown"}</span>
                  <span className="font-mono text-stone-500">{formatElapsed(c.seconds_elapsed)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {c.waiting && <span className="text-[12px] font-medium text-amber-700">Incoming</span>}
                  <HandlerBadge handler={c.handler} name={c.handler_user_id === me?.user_id ? "You" : c.handler_name} />
                  <SentimentBadge sentiment={c.sentiment} />
                </div>
                {c.intent && <div className="mt-1 truncate text-stone-500">{c.intent}</div>}
              </button>
            ))
          )}
        </section>

        <section className="flex min-h-[420px] flex-col rounded-lg border border-border bg-card">
          {current ? (
            <>
              <div className="flex-1 overflow-y-auto">
                <HandoffPanel callId={current.id} canSummarize={canAct} />
              </div>
              {canAct ? (
                <ControlsBar
                  callId={current.id}
                  handler={current.handler}
                  handlerUserId={current.handler_user_id}
                  myUserId={me?.user_id}
                  live
                />
              ) : (
                <p className="border-t border-border p-3 text-[12px] text-muted-foreground">
                  You have read-only access to calls.
                </p>
              )}
            </>
          ) : (
            <EmptyNote>Select a call to see its handoff package and controls.</EmptyNote>
          )}
        </section>
      </div>
    </div>
  );
}
