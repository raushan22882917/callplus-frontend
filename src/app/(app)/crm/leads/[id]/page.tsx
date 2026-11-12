"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRightLeft, Check, MessageSquare, Pencil, Phone, PhoneCall, Plus, RefreshCw, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  CRM_STAGES,
  CrmStage,
  TimelineItem,
  apiCreateNote,
  apiDeleteLead,
  apiGetDeals,
  apiGetLead,
  apiGetLeadTimeline,
  apiGetTasks,
  apiRescoreLead,
  apiUpdateTask,
} from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn, formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  EmptyState,
  ScoreBadge,
  StageBadge,
  dueLabel,
  formatMoney,
  selectClass,
  taskIcon,
  useMembers,
} from "@/components/crm/common";
import { LeadFormDialog } from "@/components/crm/lead-form-dialog";
import { TaskFormDialog } from "@/components/crm/task-form-dialog";
import { DealFormDialog } from "@/components/crm/deal-form-dialog";
import { useMoveLead } from "@/components/crm/use-move-lead";
import { AiWrite } from "@/components/ai/ai-write";

const timelineIcon = {
  note: MessageSquare,
  stage_change: ArrowRightLeft,
  task: Check,
  call: PhoneCall,
};

function TimelineEntry({ item }: { item: TimelineItem }) {
  const Icon = timelineIcon[item.type];
  const d = item.data as Record<string, string | number | null>;
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100">
        <Icon className="h-3 w-3 text-stone-500" />
      </span>
      <div className="min-w-0 flex-1 pb-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-stone-900">
            {item.title}
            {item.type === "task" && d.status ? (
              <span className="ml-2 font-normal text-stone-400">{String(d.task_type)} · {String(d.status)}</span>
            ) : null}
            {item.type === "call" && (
              <Link href={`/calls/${item.id}`} className="ml-2 font-normal text-stone-500 hover:underline">
                Open call
              </Link>
            )}
          </p>
          <span className="shrink-0 text-[11px] text-stone-400">{formatDate(item.at)}</span>
        </div>
        {item.body && <p className="mt-0.5 text-xs text-stone-600 whitespace-pre-wrap break-words">{item.body}</p>}
        {item.type === "call" && (
          <p className="mt-0.5 text-[11px] text-stone-400">
            {[d.sentiment, d.outcome, d.intent, d.duration_seconds ? formatDuration(Number(d.duration_seconds)) : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {item.type === "task" && d.due_at && (
          <p className="mt-0.5 text-[11px] text-stone-400">Due {formatDate(String(d.due_at))}</p>
        )}
      </div>
    </li>
  );
}

export default function LeadDetailPage() {
  const router = useRouter();
  const params = useParams();
  const leadId = params.id as string;
  const qc = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const canManage = hasPermission("customers.manage");
  const members = useMembers();
  const mover = useMoveLead();
  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [dealOpen, setDealOpen] = useState(false);
  const [note, setNote] = useState("");
  const tid = currentTenant?.id;

  const lead = useQuery({ queryKey: ["crm", "lead", tid, leadId], queryFn: () => apiGetLead(leadId), enabled: !!tid && !!leadId });
  const timeline = useQuery({ queryKey: ["crm", "timeline", tid, leadId], queryFn: () => apiGetLeadTimeline(leadId), enabled: !!tid && !!leadId });
  const openTasks = useQuery({ queryKey: ["crm", "tasks", tid, "lead", leadId], queryFn: () => apiGetTasks({ lead_id: leadId, status: "open" }), enabled: !!tid && !!leadId });
  const deals = useQuery({ queryKey: ["crm", "deals", tid, "lead", leadId], queryFn: () => apiGetDeals(), enabled: !!tid && !!leadId });

  const addNote = useMutation({
    mutationFn: () => apiCreateNote({ body: note.trim(), lead_id: leadId }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not add note")),
  });
  const complete = useMutation({
    mutationFn: (id: string) => apiUpdateTask(id, { status: "done" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["crm"] }),
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not update task")),
  });
  const rescore = useMutation({
    mutationFn: () => apiRescoreLead(leadId),
    onSuccess: () => {
      toast.success("Score recomputed");
      qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Rescore failed")),
  });
  const remove = useMutation({
    mutationFn: () => apiDeleteLead(leadId),
    onSuccess: () => {
      toast.success("Lead deleted");
      qc.invalidateQueries({ queryKey: ["crm"] });
      router.push("/crm/leads");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not delete lead")),
  });

  const l = lead.data;
  const leadDeals = (deals.data ?? []).filter((d) => d.lead_id === leadId);
  const owner = members.find((m) => m.user_id === l?.owner_user_id)?.full_name;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" aria-label="Back" onClick={() => router.push("/crm/leads")} className="h-8 w-8 p-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-stone-900">{l?.name ?? "Lead"}</h1>
              {l && <StageBadge stage={l.stage} />}
              {l && <ScoreBadge score={l.score} />}
            </div>
            <p className="text-xs text-stone-500">Lead details, tasks and activity timeline</p>
          </div>
        </div>
        {l && canManage && (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Move to stage"
              className={`${selectClass} w-40`}
              value={l.stage}
              disabled={mover.isPending}
              onChange={(e) => mover.move(l.id, e.target.value as CrmStage)}
            >
              {CRM_STAGES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => rescore.mutate()} disabled={rescore.isPending}>
              <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", rescore.isPending && "animate-spin")} />
              Rescore
            </Button>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs text-red-600"
              onClick={() => window.confirm(`Delete lead "${l.name}"?`) && remove.mutate()}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {lead.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full bg-stone-200" />
          <Skeleton className="h-80 w-full bg-stone-200" />
        </div>
      ) : !l ? (
        <Card className="p-8 text-center text-xs text-stone-500">
          Lead not found or access denied. {lead.isError ? getApiErrorMessage(lead.error, "") : ""}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <Card className="bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm">Details</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5 text-xs">
                {[
                  ["Phone", l.phone],
                  ["Email", l.email],
                  ["Source", l.source],
                  ["Value", parseFloat(l.value) > 0 ? formatMoney(l.value, l.currency) : null],
                  ["Owner", owner],
                  ["Created", formatDate(l.created_at)],
                  ["Lost reason", l.lost_reason],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-3">
                    <span className="text-stone-500">{k}</span>
                    <span className="text-right text-stone-900 break-all">{v || "—"}</span>
                  </div>
                ))}
                {l.customer_id && (
                  <div className="flex justify-between gap-3">
                    <span className="text-stone-500">Customer</span>
                    <Link href={`/customers/${l.customer_id}`} className="text-stone-900 hover:underline">
                      Linked customer
                    </Link>
                  </div>
                )}
                {l.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {l.tags.map((t) => (
                      <span key={t} className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px]">{t}</span>
                    ))}
                  </div>
                )}
                {Object.keys(l.custom_fields).length > 0 && (
                  <pre className="mt-2 rounded-lg bg-stone-50 p-2 text-[11px] overflow-x-auto">
                    {JSON.stringify(l.custom_fields, null, 2)}
                  </pre>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm">Score breakdown</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-1.5 text-xs">
                {l.score_breakdown.length === 0 ? (
                  <p className="text-stone-500">Not scored yet. Use Rescore.</p>
                ) : (
                  l.score_breakdown.map((b, i) => (
                    <div key={i} className="flex justify-between gap-3">
                      <span className="text-stone-600">{b.detail}</span>
                      <span className={cn("font-mono", b.points < 0 ? "text-red-500" : "text-emerald-600")}>
                        {b.points > 0 ? "+" : ""}{b.points}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3 border-b border-stone-200 flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm">Deals</CardTitle>
                {canManage && (
                  <Button variant="ghost" size="sm" aria-label="New deal" onClick={() => setDealOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                )}
              </CardHeader>
              <CardContent className="pt-4 space-y-2 text-xs">
                {leadDeals.length === 0 ? (
                  <p className="text-stone-500">No deals for this lead.</p>
                ) : (
                  leadDeals.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-2">
                      <span className="font-medium text-stone-900">{d.title}</span>
                      <span className="flex items-center gap-2">
                        <StageBadge stage={d.stage} />
                        <span className="font-mono">{formatMoney(d.value, d.currency)}</span>
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <Card className="bg-card">
              <CardHeader className="pb-3 border-b border-stone-200 flex-row items-center justify-between space-y-0">
                <CardTitle className="text-sm">Open follow-ups</CardTitle>
                {canManage && (
                  <Button variant="outline" size="sm" className="text-xs" onClick={() => setTaskOpen(true)}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add task
                  </Button>
                )}
              </CardHeader>
              <CardContent className="pt-2">
                {openTasks.isLoading ? (
                  <Spinner className="mx-auto my-6 h-4 w-4 animate-spin text-stone-400" />
                ) : (openTasks.data ?? []).length === 0 ? (
                  <p className="py-4 text-center text-xs text-stone-500">No open follow-ups.</p>
                ) : (
                  <ul className="divide-y divide-stone-200/60">
                    {openTasks.data!.map((t) => {
                      const Icon = taskIcon[t.type] ?? Phone;
                      const due = dueLabel(t.due_at, false);
                      return (
                        <li key={t.id} className="flex items-center gap-3 py-2.5">
                          <Icon className="h-4 w-4 text-stone-400" aria-hidden />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-stone-900">{t.title}</p>
                            <p className={cn("text-[11px] text-stone-500", due.overdue && "text-red-500")}>{due.text}</p>
                          </div>
                          {canManage && (
                            <Button variant="ghost" size="sm" aria-label="Mark done" onClick={() => complete.mutate(t.id)}>
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm">Timeline</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {canManage && (
                  <form
                    className="mb-5 space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (note.trim()) addNote.mutate();
                    }}
                  >
                    <Textarea
                      aria-label="Add a note"
                      placeholder="Add a note..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      className="text-xs"
                    />
                    <div className="flex items-center justify-between">
                      <AiWrite kind="note" label="Write a note" value={note} onApply={setNote} context={{ Lead: lead.data?.name ?? "" }} />
                      <Button type="submit" size="sm" className="text-xs" disabled={!note.trim() || addNote.isPending}>
                        {addNote.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                        Add note
                      </Button>
                    </div>
                  </form>
                )}
                {timeline.isLoading ? (
                  <Spinner className="mx-auto my-6 h-4 w-4 animate-spin text-stone-400" />
                ) : timeline.isError ? (
                  <EmptyState title="Could not load timeline" hint={getApiErrorMessage(timeline.error)} />
                ) : (timeline.data ?? []).length === 0 ? (
                  <EmptyState title="No activity yet" hint="Notes, follow-ups, stage changes and calls with this lead appear here." />
                ) : (
                  <ul>
                    {timeline.data!.map((item) => (
                      <TimelineEntry key={`${item.type}-${item.id}`} item={item} />
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={l} />
      <TaskFormDialog open={taskOpen} onOpenChange={setTaskOpen} leadId={leadId} />
      <DealFormDialog open={dealOpen} onOpenChange={setDealOpen} leadId={leadId} />
    </div>
  );
}
