"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGetAIAgent, apiGetAgentFlow, apiSaveAgentFlow, apiGetCalls } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn, formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/badge";
import { ArrowLeft, PhoneCall, FlaskConical, Save, PhoneIncoming, PhoneOutgoing, Settings2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { toast } from "sonner";
import { CallFlowCanvas, DEFAULT_NODES, DEFAULT_EDGES, type FlowNode, type FlowEdge } from "@/components/calls/call-flow-canvas";
import { normalizeNode } from "@/components/calls/flow/flow-model";
import { useFlowHistory } from "@/components/calls/flow/use-flow-history";
import { FlowSettingsDialog } from "@/components/calls/flow/flow-settings-dialog";
import { TestStudioPanel } from "@/components/calls/test-studio/test-studio-panel";

const PANEL_MIN = 360;
const PANEL_MAX = 760;
const PANEL_KEY = "flow-studio-panel-width";

function loadEdges(raw: object[], nodeIds: Set<string>): FlowEdge[] {
  return (raw as Partial<FlowEdge>[])
    .filter((e) => e && typeof e.from === "string" && typeof e.to === "string" && nodeIds.has(e.from) && nodeIds.has(e.to))
    .map((e, i) => ({ id: e.id || `edge-${i}-${e.from}-${e.to}`, from: e.from!, to: e.to!, label: e.label || "" }));
}

export default function FlowStudioPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const agentId = params.agentId as string;
  const { hasPermission } = useAuthStore();
  const canManage = hasPermission("agents.manage");

  const [tab, setTab] = useState<"flow" | "logs">("flow");
  const [isTestOpen, setIsTestOpen] = useState(false);
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [panelWidth, setPanelWidth] = useState(420);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [testStartNode, setTestStartNode] = useState<string | null>(null);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [visitedNodeIds, setVisitedNodeIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const flow = useFlowHistory({ nodes: DEFAULT_NODES, edges: DEFAULT_EDGES });
  const { nodes, edges, dirty } = flow;

  const agentQuery = useQuery({ queryKey: ["ai-agent", agentId], queryFn: () => apiGetAIAgent(agentId), enabled: !!agentId });
  const flowQuery = useQuery({ queryKey: ["agent-flow", agentId], queryFn: () => apiGetAgentFlow(agentId), enabled: !!agentId });
  const callsQuery = useQuery({ queryKey: ["calls", "by-agent", agentId], queryFn: () => apiGetCalls(100, 0, agentId), enabled: !!agentId && tab === "logs" });

  // Seed the canvas from the saved flow (nodes AND connections) once it loads; fall
  // back to the starter template only when this agent has never had a flow saved.
  useEffect(() => {
    if (hydrated || !flowQuery.data) return;
    const saved = flowQuery.data;
    if (saved.nodes.length > 0) {
      const loaded = (saved.nodes as (Partial<FlowNode> & { id: string })[]).filter((n) => n && n.id).map(normalizeNode);
      flow.reset({ nodes: loaded, edges: loadEdges(saved.edges || [], new Set(loaded.map((n) => n.id))) });
    } else {
      flow.reset({ nodes: DEFAULT_NODES, edges: DEFAULT_EDGES });
    }
    setHydrated(true);
  }, [flowQuery.data, hydrated, flow]);

  useEffect(() => {
    try {
      const w = Number(localStorage.getItem(PANEL_KEY));
      if (w >= PANEL_MIN && w <= PANEL_MAX) setPanelWidth(w);
    } catch {}
  }, []);

  const saveMutation = useMutation({
    mutationFn: (snap: { nodes: FlowNode[]; edges: FlowEdge[] }) => apiSaveAgentFlow(agentId, { ...snap, publish: true }),
    onSuccess: (result, snap) => {
      flow.markSaved(snap);
      toast.success(`Flow saved as v${result.version}`, { description: "Live calls now use this flow." });
      queryClient.setQueryData(["agent-flow", agentId], result);
      queryClient.invalidateQueries({ queryKey: ["ai-agent", agentId] });
    },
    onError: (err: ApiErrorLike) => toast.error("Failed to save flow", { description: getApiErrorMessage(err, "Please try again.") }),
  });
  const save = useCallback(() => {
    if (!canManage || saveMutation.isPending) return;
    saveMutation.mutate({ nodes, edges });
  }, [canManage, saveMutation, nodes, edges]);

  // Keyboard: Cmd/Ctrl+S save, Cmd/Ctrl+Z undo, Shift+Cmd/Ctrl+Z (or Ctrl+Y) redo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || tab !== "flow") return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        save();
        return;
      }
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        flow.undo();
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        flow.redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, flow, tab]);

  // Don't lose work by closing the tab.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onNodeActivity = useCallback((active: string | null, visited: string[]) => {
    setActiveNodeId(active);
    setVisitedNodeIds(visited);
  }, []);

  const openTest = (startNode: string | null = null) => {
    setTestStartNode(startNode);
    setIsTestOpen(true);
    setTab("flow");
  };
  const closeTest = () => {
    setIsTestOpen(false);
    onNodeActivity(null, []);
  };

  // Drag the panel's left edge to resize it.
  const dragging = useRef(false);
  const startResize = (e: React.PointerEvent) => {
    dragging.current = true;
    const startX = e.clientX;
    const startW = panelWidth;
    const move = (ev: PointerEvent) => dragging.current && setPanelWidth(Math.max(PANEL_MIN, Math.min(PANEL_MAX, startW + startX - ev.clientX)));
    const up = (ev: PointerEvent) => {
      dragging.current = false;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      try {
        localStorage.setItem(PANEL_KEY, String(Math.max(PANEL_MIN, Math.min(PANEL_MAX, startW + startX - ev.clientX))));
      } catch {}
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const agent = agentQuery.data;
  const saved = flowQuery.data;
  const calls = callsQuery.data || [];
  const goBack = () => {
    if (dirty && !confirm("You have unsaved changes. Leave without saving?")) return;
    router.push("/calls");
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" onClick={goBack} className="h-8 w-8 shrink-0 p-0 text-stone-500 hover:text-stone-900 " aria-label="Back to calls">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          {agentQuery.isLoading ? (
            <Skeleton className="h-6 w-40 bg-stone-200" />
          ) : (
            <h1 className="truncate text-lg font-bold tracking-tight text-stone-900">{agent?.name || "Untitled Agent"}</h1>
          )}
          {!flowQuery.isLoading && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium",
                saved && saved.version > 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 "
                  : "border-stone-200 bg-stone-100 text-stone-500 "
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {saved && saved.version > 0 ? `v${saved.version} ${saved.published ? "live" : "draft"}` : "Never saved"}
            </span>
          )}
          {hydrated && dirty && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ">
              <span className="h-1.5 w-1.5 rounded-full bg-current" /> Unsaved changes
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 ">
            {(["flow", "logs"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  tab === t ? "bg-card text-stone-900 " : "text-stone-500 hover:text-stone-800"
                )}
              >
                {t === "flow" ? "Flow Studio" : `Call Logs${tab === "logs" ? ` (${calls.length})` : ""}`}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)} className="border-stone-200 bg-card text-xs ">
            <Settings2 className="mr-1.5 h-3.5 w-3.5" /> Agent settings
          </Button>
          <Button variant="outline" size="sm" asChild className="border-stone-200 bg-card text-xs ">
            <Link href="/calls">
              <PhoneCall className="mr-1.5 h-3.5 w-3.5" /> Phone Call
            </Link>
          </Button>
          <Button
            variant={isTestOpen ? "default" : "outline"}
            size="sm"
            onClick={() => (isTestOpen ? closeTest() : openTest(null))}
            className={
              isTestOpen
                ? "bg-primary text-xs text-white hover:bg-primary/85"
                : "border-stone-200 bg-stone-50 text-xs text-stone-700 hover:bg-stone-50 "
            }
          >
            <FlaskConical className="mr-1.5 h-3.5 w-3.5" /> Test Agent
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={save}
              disabled={saveMutation.isPending || !hydrated}
              title="Save and publish (⌘S)"
              className={cn("text-xs font-medium text-white", dirty ? "bg-emerald-600 hover:bg-emerald-500" : "bg-emerald-600/70 hover:bg-emerald-600")}
            >
              {saveMutation.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-1.5 h-3.5 w-3.5" />}
              {dirty ? "Save" : "Saved"}
            </Button>
          )}
        </div>
      </div>

      {/* Body */}
      {tab === "flow" ? (
        <div className="flex h-[calc(100dvh-12.5rem)] min-h-[600px] gap-0">
          <div className="min-w-0 flex-1">
            {!hydrated ? (
              <Skeleton className="h-full w-full rounded-lg bg-stone-100" />
            ) : (
              <CallFlowCanvas
                nodes={nodes}
                edges={edges}
                onChange={flow.set}
                activeNodeId={isTestOpen ? activeNodeId : null}
                visitedNodeIds={isTestOpen ? visitedNodeIds : []}
                readOnly={!canManage}
                canUndo={flow.canUndo}
                canRedo={flow.canRedo}
                onUndo={flow.undo}
                onRedo={flow.redo}
                onOpenSettings={() => setSettingsOpen(true)}
                onTestFromNode={(id) => openTest(nodes.find((n) => n.id === id)?.type === "start" ? null : id)}
                agentName={agent?.name}
                refitKey={isTestOpen ? `open-${panelExpanded ? PANEL_MAX : panelWidth}` : "closed"}
                className="h-full"
              />
            )}
          </div>
          {isTestOpen && (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Test Studio"
                onPointerDown={startResize}
                className="group hidden w-3 shrink-0 cursor-col-resize items-center justify-center md:flex"
              >
                <div className="h-10 w-1 rounded-full bg-stone-200 transition-colors group-hover:bg-stone-500" />
              </div>
              <div
                className="fixed inset-0 z-40 shrink-0 md:static md:z-auto md:h-full"
              >
                <div className="h-full md:w-[var(--panel-w)]" style={{ ["--panel-w" as string]: `${panelExpanded ? PANEL_MAX : panelWidth}px` }}>
                  <TestStudioPanel
                    agentId={agentId}
                    agent={agent}
                    nodes={nodes}
                    edges={edges}
                    dirty={dirty}
                    startNodeId={testStartNode}
                    onStartNodeChange={setTestStartNode}
                    onNodeActivity={onNodeActivity}
                    expanded={panelExpanded}
                    onToggleExpanded={() => setPanelExpanded((v) => !v)}
                    onClose={closeTest}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          {callsQuery.isLoading ? (
            <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
              <Spinner className="h-5 w-5 animate-spin" />
              <span className="text-xs">Loading telephony logs...</span>
            </div>
          ) : calls.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
              <PhoneCall className="h-8 w-8 stroke-1 text-stone-300 mb-2" />
              <p className="text-xs">No calls have used this agent yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-medium text-[11px] ">Direction</th>
                    <th className="px-4 py-3 font-medium text-[11px] ">To / From</th>
                    <th className="px-4 py-3 font-medium text-[11px] ">Status</th>
                    <th className="px-4 py-3 font-medium text-[11px] ">Duration</th>
                    <th className="px-4 py-3 font-medium text-[11px] ">Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/60">
                  {calls.map((call) => (
                    <tr
                      key={call.id}
                      onClick={() => router.push(`/calls/${call.id}`)}
                      className="hover:bg-stone-50/80 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 text-stone-700">
                          {call.direction === "inbound" ? (
                            <PhoneIncoming className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <PhoneOutgoing className="h-3.5 w-3.5 text-blue-500" />
                          )}
                          {call.direction}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-stone-700">
                        {call.to_number}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={call.status} />
                      </td>
                      <td className="px-4 py-3.5 text-stone-500">
                        {formatDuration(call.duration_seconds || 0)}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500">
                        {call.started_at ? formatDate(call.started_at) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <FlowSettingsDialog agent={agent} open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
