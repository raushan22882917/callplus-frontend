"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, CircleDashed, Pencil, Play, Plus, Sparkles, Trash2, XCircle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  apiDeleteTestCase,
  apiListTestCases,
  apiListTestRuns,
  apiSaveTestCase,
  apiStartTestRuns,
  apiSuggestTestCases,
  type TestCase,
  type TestCheck,
  type TestCheckType,
  type TestRun,
} from "@/lib/api/endpoints";
import type { ApiErrorLike } from "@/lib/api/client";
import type { FlowEdge, FlowNode } from "@/components/calls/flow/flow-model";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TurnView, type StudioTurn } from "./turn-view";

const CHECKS: { type: TestCheckType; label: string; hint: string }[] = [
  { type: "judge", label: "AI judge", hint: "Plain-English rule, e.g. “Confirms the booking time before ending”" },
  { type: "must_reach_node", label: "Reaches step", hint: "The conversation must get to this step" },
  { type: "must_call_tool", label: "Calls tool", hint: "e.g. create_ticket" },
  { type: "must_not_call_tool", label: "Never calls tool", hint: "e.g. transfer_call" },
  { type: "must_say", label: "Says", hint: "A word or phrase the agent must say" },
  { type: "must_not_say", label: "Never says", hint: "A word or phrase the agent must never say" },
  { type: "must_end", label: "Ends the call", hint: "The call reaches an End step" },
];
const TOOLS = ["create_ticket", "schedule_callback", "get_customer", "list_recent_tickets", "add_customer_note", "search_knowledge_base", "send_whatsapp_message", "send_email", "create_customer_payment_link", "transfer_call"];

const emptyCase = (): TestCase => ({ name: "", persona: "", opening: "", variables: {}, checks: [{ type: "judge", value: "" }], max_turns: 8, enabled: true });
const errText = (e: unknown) => (e as ApiErrorLike)?.response?.data?.detail || "Please try again.";

export function runToTurns(run: TestRun): StudioTurn[] {
  return run.transcript.map((t, i) => ({
    id: `${run.id}-${i}`,
    role: t.role,
    content: t.content,
    nodeId: t.node_id,
    nodeReason: t.node_reason,
    events: t.events,
    latencyMs: t.latency_ms,
    tokens: (t.events || []).reduce((a, e) => a + (e.type === "llm" ? Number(e.usage?.total_tokens || 0) : 0), 0) || undefined,
    greeting: t.greeting,
    ended: t.ended,
  }));
}

function StatusIcon({ run }: { run?: TestRun }) {
  if (!run) return <CircleDashed className="h-4 w-4 text-stone-400" />;
  if (run.status === "queued" || run.status === "running") return <Spinner className="h-4 w-4 animate-spin text-stone-500" />;
  if (run.status === "passed") return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  return <XCircle className="h-4 w-4 text-rose-500" />;
}

export function ScenariosTab({ agentId, nodes, edges, agentName, dirty }: { agentId: string; nodes: FlowNode[]; edges: FlowEdge[]; agentName?: string; dirty: boolean }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<TestCase | null>(null);
  const [suggestions, setSuggestions] = useState<TestCase[] | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [viewRun, setViewRun] = useState<TestRun | null>(null);

  const cases = useQuery({ queryKey: ["test-cases", agentId], queryFn: () => apiListTestCases(agentId) });
  const runs = useQuery({
    queryKey: ["test-runs", agentId],
    queryFn: () => apiListTestRuns(agentId),
    refetchInterval: (q) => ((q.state.data || []).some((r) => r.status === "queued" || r.status === "running") ? 2500 : false),
  });
  const latestByCase = useMemo(() => {
    const m: Record<string, TestRun> = {};
    (runs.data || []).forEach((r) => r.case_id && !m[r.case_id] && (m[r.case_id] = r));
    return m;
  }, [runs.data]);
  const batch = useMemo(() => (runs.data || []).filter((r) => r.batch_id === batchId), [runs.data, batchId]);
  const batchDone = batch.length > 0 && batch.every((r) => !["queued", "running"].includes(r.status));
  useEffect(() => {
    if (batchId && batchDone) {
      const passed = batch.filter((r) => r.passed).length;
      toast[passed === batch.length ? "success" : "error"](`${passed} of ${batch.length} tests passed`);
      setBatchId(null);
    }
  }, [batchId, batchDone, batch]);

  const save = useMutation({
    mutationFn: (c: TestCase) => apiSaveTestCase(agentId, c),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["test-cases", agentId] }),
    onError: (e) => toast.error("Couldn't save the test", { description: errText(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteTestCase(agentId, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["test-cases", agentId] }),
  });
  const suggest = useMutation({
    mutationFn: () => apiSuggestTestCases(agentId, { nodes, edges }),
    onSuccess: (s) => (s.length ? setSuggestions(s) : toast.error("No suggestions came back. Try again.")),
    onError: (e) => toast.error("Couldn't suggest tests", { description: errText(e) }),
  });
  const run = useMutation({
    mutationFn: (caseIds?: string[]) => apiStartTestRuns(agentId, { nodes, edges, case_ids: caseIds }),
    onSuccess: (r) => {
      setBatchId(r.batch_id);
      qc.invalidateQueries({ queryKey: ["test-runs", agentId] });
    },
    onError: (e) => toast.error("Couldn't start the tests", { description: errText(e) }),
  });

  const list = cases.data || [];
  const running = !!batchId;
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 p-3">
        <Button size="sm" onClick={() => run.mutate(undefined)} disabled={!list.some((c) => c.enabled) || running || run.isPending} className="bg-primary text-white hover:bg-primary/85">
          {running ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Play className="mr-1.5 h-3.5 w-3.5" />}
          {running ? `Running ${batch.filter((r) => !["queued", "running"].includes(r.status)).length}/${batch.length}…` : "Run all"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setEditing(emptyCase())}>
          <Plus className="mr-1.5 h-3.5 w-3.5" /> New test
        </Button>
        <Button size="sm" variant="outline" onClick={() => suggest.mutate()} disabled={suggest.isPending}>
          {suggest.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />} Suggest tests
        </Button>
      </div>
      <p className="border-b border-stone-200 px-3 py-2 text-[11px] text-stone-500">
        A simulated caller plays each scenario against {dirty ? "your unsaved canvas" : "this flow"}. Tools are simulated — nothing real is created.
      </p>
      <div className="flex-1 overflow-y-auto p-3">
        {cases.isLoading ? (
          <Spinner className="mx-auto mt-8 h-5 w-5 animate-spin text-stone-400" />
        ) : list.length === 0 ? (
          <div className="mt-6 text-center text-sm text-stone-500">
            <p className="font-medium text-stone-700">No saved tests yet</p>
            <p className="mt-1 text-xs">Click Suggest tests to get a starting set from your flow, or write your own.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((c) => {
              const last = latestByCase[c.id!];
              return (
                <li key={c.id} className={cn("rounded-lg border border-stone-200 p-3", !c.enabled && "opacity-60")}>
                  <div className="flex items-start gap-2">
                    <StatusIcon run={last} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="line-clamp-2 text-xs text-stone-500">{c.persona}</p>
                      {last && !["queued", "running"].includes(last.status) && (
                        <button type="button" onClick={() => setViewRun(last)} className="mt-1 text-[11px] text-stone-700 underline-offset-2 hover:underline">
                          {last.status === "error" ? "Error — view" : `${last.results.filter((r) => r.passed).length}/${last.results.length} checks passed — view run`}
                        </button>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Run" disabled={running} onClick={() => run.mutate([c.id!])}>
                        <Play className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Edit" onClick={() => setEditing(c)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Delete" onClick={() => confirm(`Delete "${c.name}"?`) && remove.mutate(c.id!)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editing && (
        <CaseEditor
          initial={editing}
          nodes={nodes}
          saving={save.isPending}
          onClose={() => setEditing(null)}
          onSave={(c) => save.mutate(c, { onSuccess: () => setEditing(null) })}
        />
      )}
      {suggestions && (
        <Dialog open onOpenChange={(o) => !o && setSuggestions(null)}>
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Suggested tests</DialogTitle>
              <DialogDescription>Drafted from your flow. Add the ones you want — you can edit them afterwards.</DialogDescription>
            </DialogHeader>
            <ul className="space-y-2">
              {suggestions.map((s, i) => (
                <li key={i} className="rounded-lg border border-stone-200 p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-stone-500">{s.persona}</p>
                      <p className="mt-1 text-[11px] text-stone-400">{s.checks.length} checks</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => save.mutate(s, { onSuccess: () => setSuggestions((cur) => (cur || []).filter((_, k) => k !== i)) })}
                    >
                      Add
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button
                onClick={async () => {
                  for (const s of suggestions) await save.mutateAsync(s);
                  setSuggestions(null);
                }}
              >
                Add all
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {viewRun && <RunDialog run={viewRun} nodes={nodes} agentName={agentName} onClose={() => setViewRun(null)} />}
    </div>
  );
}

function CaseEditor({ initial, nodes, saving, onClose, onSave }: { initial: TestCase; nodes: FlowNode[]; saving: boolean; onClose: () => void; onSave: (c: TestCase) => void }) {
  const [c, setC] = useState<TestCase>(initial);
  const setCheck = (i: number, ch: Partial<TestCheck>) => setC({ ...c, checks: c.checks.map((x, k) => (k === i ? { ...x, ...ch } : x)) });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial.id ? "Edit test" : "New test"}</DialogTitle>
          <DialogDescription>A simulated caller plays this scenario; the checks decide pass or fail.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Name</Label>
            <Input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="Books a Saturday haircut" />
          </div>
          <div className="grid gap-1.5">
            <Label>Caller persona and goal</Label>
            <Textarea rows={3} value={c.persona} onChange={(e) => setC({ ...c, persona: e.target.value })} placeholder="Priya, a regular, wants a haircut this Saturday around 6pm. Short answers; a bit impatient." />
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div className="grid gap-1.5">
              <Label>First thing the caller says (optional)</Label>
              <Input value={c.opening} onChange={(e) => setC({ ...c, opening: e.target.value })} placeholder="Hi, can I book a haircut?" />
            </div>
            <div className="grid gap-1.5">
              <Label>Max turns</Label>
              <Input type="number" min={1} max={20} value={c.max_turns} onChange={(e) => setC({ ...c, max_turns: Math.max(1, Math.min(20, Number(e.target.value) || 8)) })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Caller name (for customer lookup)</Label>
              <Input value={c.variables.caller_name || ""} onChange={(e) => setC({ ...c, variables: { ...c.variables, caller_name: e.target.value } })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Caller phone</Label>
              <Input value={c.variables.caller_phone || ""} onChange={(e) => setC({ ...c, variables: { ...c.variables, caller_phone: e.target.value } })} placeholder="+91…" />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Checks</Label>
            {c.checks.map((ch, i) => {
              const meta = CHECKS.find((x) => x.type === ch.type)!;
              return (
                <div key={i} className="grid grid-cols-[150px_1fr_36px] items-center gap-2">
                  <Select value={ch.type} onValueChange={(v) => setCheck(i, { type: v as TestCheckType, value: "" })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHECKS.map((x) => (
                        <SelectItem key={x.type} value={x.type}>
                          {x.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {ch.type === "must_reach_node" ? (
                    <Select value={ch.value} onValueChange={(v) => setCheck(i, { value: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a step" />
                      </SelectTrigger>
                      <SelectContent>
                        {nodes.filter((n) => n.type !== "global").map((n) => (
                          <SelectItem key={n.id} value={n.id}>
                            {n.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : ch.type === "must_call_tool" || ch.type === "must_not_call_tool" ? (
                    <Select value={ch.value} onValueChange={(v) => setCheck(i, { value: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a tool" />
                      </SelectTrigger>
                      <SelectContent>
                        {TOOLS.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : ch.type === "must_end" ? (
                    <p className="text-xs text-stone-500">{meta.hint}</p>
                  ) : (
                    <Input value={ch.value} onChange={(e) => setCheck(i, { value: e.target.value })} placeholder={meta.hint} />
                  )}
                  <Button variant="ghost" size="icon" aria-label="Remove check" onClick={() => setC({ ...c, checks: c.checks.filter((_, k) => k !== i) })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
            <Button variant="outline" size="sm" className="w-fit" onClick={() => setC({ ...c, checks: [...c.checks, { type: "judge", value: "" }] })} disabled={c.checks.length >= 20}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add check
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={saving || !c.name.trim() || !c.persona.trim()}
            onClick={() => onSave({ ...c, checks: c.checks.filter((x) => x.type === "must_end" || x.value.trim()) })}
          >
            {saving && <Spinner className="mr-1.5 h-4 w-4 animate-spin" />} Save test
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RunDialog({ run, nodes, agentName, onClose }: { run: TestRun; nodes: FlowNode[]; agentName?: string; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StatusIcon run={run} /> {run.case_name}
          </DialogTitle>
          <DialogDescription>
            {run.status === "error" ? run.error : `${run.results.filter((r) => r.passed).length} of ${run.results.length} checks passed`} · {(run.duration_ms / 1000).toFixed(1)}s ·{" "}
            {run.total_tokens.toLocaleString()} tokens · {run.flow_version ? `flow v${run.flow_version}` : "unsaved canvas"}
          </DialogDescription>
        </DialogHeader>
        {run.results.length > 0 && (
          <ul className="space-y-1.5">
            {run.results.map((r, i) => (
              <li key={i} className={cn("flex gap-2 rounded-lg border px-3 py-2 text-xs", r.passed ? "border-emerald-500/30 bg-emerald-500/5" : "border-rose-500/30 bg-rose-500/5")}>
                {r.passed ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />}
                <span>
                  <strong>{CHECKS.find((c) => c.type === r.check.type)?.label}</strong>
                  {r.check.value && r.check.type !== "must_reach_node" ? ` “${r.check.value}”` : ""} — {r.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3 ">
          {runToTurns(run).map((t) => (
            <TurnView key={t.id} turn={t} nodes={nodes} agentName={agentName} />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function HistoryTab({ agentId, nodes, agentName }: { agentId: string; nodes: FlowNode[]; agentName?: string }) {
  const runs = useQuery({ queryKey: ["test-runs", agentId], queryFn: () => apiListTestRuns(agentId) });
  const [viewRun, setViewRun] = useState<TestRun | null>(null);
  const batches = useMemo(() => {
    const m = new Map<string, TestRun[]>();
    (runs.data || []).forEach((r) => {
      const k = r.batch_id || r.id;
      m.set(k, [...(m.get(k) || []), r]);
    });
    return [...m.values()];
  }, [runs.data]);
  if (runs.isLoading) return <Spinner className="mx-auto mt-8 h-5 w-5 animate-spin text-stone-400" />;
  if (!batches.length) return <p className="mt-8 text-center text-sm text-stone-500">No test runs yet.</p>;
  return (
    <div className="h-full space-y-3 overflow-y-auto p-3">
      {batches.map((b) => {
        const done = b.filter((r) => !["queued", "running"].includes(r.status));
        const passed = b.filter((r) => r.passed).length;
        return (
          <div key={b[0].batch_id || b[0].id} className="rounded-lg border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-200 px-3 py-2 text-xs">
              <span className="font-medium">{b[0].created_at ? new Date(b[0].created_at).toLocaleString() : ""}</span>
              <span className={cn(done.length < b.length ? "text-stone-500" : passed === b.length ? "text-emerald-600" : "text-rose-600")}>
                {done.length < b.length ? `running ${done.length}/${b.length}` : `${passed}/${b.length} passed`} · {b[0].flow_version ? `v${b[0].flow_version}` : "unsaved"}
              </span>
            </div>
            <ul>
              {b.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setViewRun(r)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-stone-50">
                    <StatusIcon run={r} /> <span className="flex-1 truncate">{r.case_name}</span>
                    <span className="text-stone-400">{r.duration_ms ? `${(r.duration_ms / 1000).toFixed(0)}s` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {viewRun && <RunDialog run={viewRun} nodes={nodes} agentName={agentName} onClose={() => setViewRun(null)} />}
    </div>
  );
}
