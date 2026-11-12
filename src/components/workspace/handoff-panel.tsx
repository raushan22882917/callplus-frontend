"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { apiGetHandoff, apiSummarizeHandoff } from "@/lib/api/workspace";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HandlerBadge, SentimentBadge } from "@/components/workspace/common";

export function HandoffPanel({ callId, canSummarize }: { callId: string; canSummarize: boolean }) {
  const qc = useQueryClient();
  const handoff = useQuery({
    queryKey: ["workspace", "handoff", callId],
    queryFn: () => apiGetHandoff(callId),
    refetchInterval: 4000,
  });
  const summarize = useMutation({
    mutationFn: () => apiSummarizeHandoff(callId),
    onSuccess: (data) => qc.setQueryData(["workspace", "handoff", callId], data),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not generate summary")),
  });

  if (handoff.isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Spinner className="h-5 w-5 animate-spin text-stone-400" />
      </div>
    );
  }
  if (handoff.isError || !handoff.data) {
    return <p className="p-4 text-xs text-red-500">{getApiErrorMessage(handoff.error, "Could not load call details")}</p>;
  }
  const h = handoff.data;

  return (
    <div className="grid gap-4 p-4 text-xs lg:grid-cols-2">
      <div className="space-y-4">
        <section aria-label="Customer">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-stone-900">
              {h.customer?.name ?? "Unknown caller"}
            </span>
            {h.customer?.is_vip && <Badge variant="warning" className="text-[11px]">VIP</Badge>}
            <HandlerBadge handler={h.handler} />
          </div>
          <p className="mt-1 font-mono text-stone-500">{h.customer?.phone ?? h.from_number ?? "—"}</p>
          {h.customer?.email && <p className="text-stone-500">{h.customer.email}</p>}
        </section>

        <section aria-label="AI summary" className="rounded-lg border border-stone-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-medium text-stone-900">AI summary</span>
            {canSummarize && (
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={summarize.isPending} onClick={() => summarize.mutate()}>
                {summarize.isPending ? <Spinner className="mr-1 h-3 w-3 animate-spin" /> : <Sparkles className="mr-1 h-3 w-3" />}
                {h.summary ? "Refresh" : "Generate"}
              </Button>
            )}
          </div>
          <p className="text-stone-700">{h.summary ?? "No summary yet for this call."}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <SentimentBadge sentiment={h.sentiment} />
            {h.intent && <Badge variant="outline" className="text-[11px]">{h.intent}</Badge>}
            {h.outcome && <Badge variant="outline" className="text-[11px]">{h.outcome.replace(/_/g, " ")}</Badge>}
          </div>
        </section>

        <section aria-label="Suggested next action" className="rounded-lg border border-emerald-600/30 bg-emerald-600/5 p-3">
          <div className="font-medium text-stone-900">Suggested next action</div>
          <p className="mt-1 text-stone-700">{h.suggested_next_action.label}</p>
          <p className="text-stone-500">{h.suggested_next_action.reason}</p>
        </section>

        {h.recording_url && (
          <section aria-label="Recording">
            <audio controls src={h.recording_url} className="w-full" />
          </section>
        )}
      </div>

      <div className="space-y-4">
        <section aria-label="Transcript">
          <div className="mb-2 font-medium text-stone-900">Transcript</div>
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-stone-200 p-3">
            {h.transcript.length === 0 && <p className="text-stone-500">Nothing said yet.</p>}
            {h.transcript.map((m, i) => (
              <div key={i} className={m.sender === "caller" ? "text-stone-900" : "text-stone-500"}>
                <span className="mr-1 font-semibold capitalize">{m.sender.replace("_", " ")}:</span>
                {m.text}
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Open tickets">
          <div className="mb-1 font-medium text-stone-900">Tickets</div>
          {h.tickets.length === 0 ? (
            <p className="text-stone-500">No tickets.</p>
          ) : (
            <ul className="space-y-1">
              {h.tickets.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2">
                  <span className="truncate">{t.subject}</span>
                  <Badge variant="outline" className="text-[11px] capitalize">{t.status} · {t.priority}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Previous calls">
          <div className="mb-1 font-medium text-stone-900">Previous calls</div>
          {h.previous_calls.length === 0 ? (
            <p className="text-stone-500">First call from this customer.</p>
          ) : (
            <ul className="space-y-1.5">
              {h.previous_calls.map((c) => (
                <li key={c.id}>
                  <span className="text-stone-500">{c.started_at ? new Date(c.started_at).toLocaleDateString() : "—"} · </span>
                  {c.summary ?? c.outcome ?? "No summary"}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
