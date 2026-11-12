"use client";

import "@xyflow/react/dist/style.css";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  getBezierPath,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type EdgeProps,
  type Node,
  type NodeChange,
  type NodeProps,
} from "@xyflow/react";
import { AlertTriangle, Copy, FlaskConical, LayoutGrid, Maximize, Pencil, Plus, Redo2, Settings, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  NODE_TYPES,
  NODE_WIDTH,
  autoLayout,
  makeNode,
  normalizeNode,
  validateFlow,
  withType,
  type FlowEdge,
  type FlowIssue,
  type FlowNode,
  type FlowNodeType,
} from "@/components/calls/flow/flow-model";

export type { FlowEdge, FlowNode } from "@/components/calls/flow/flow-model";

// Starter template for an agent that has never had a flow saved.
export const DEFAULT_NODES: FlowNode[] = [
  {
    ...makeNode("global", []),
    id: "node-global",
    title: "Global rules",
    stepNumber: 0,
    prompt:
      "# OVERALL GOAL: You are Sam, an AI voice assistant for this business. Keep a professional, calm and friendly tone. Never make up policies or prices — use the knowledge base.",
    x: -340,
    y: 40,
  },
  {
    ...makeNode("start", []),
    id: "node-start",
    title: "Start call",
    stepNumber: 1,
    prompt:
      "# MAIN ACTION POINT AT THIS STAGE: Greet the caller, say your name and the company name, ask for their name and how you can help — in one natural opening.",
    x: 120,
    y: 40,
  },
  {
    ...makeNode("agent", []),
    id: "node-agent",
    title: "Main agenda and questions",
    stepNumber: 2,
    prompt: "# MAIN ACTION POINT AT THIS STEP: Identify what the caller needs and ask clarifying questions before moving to close or hand off.",
    x: 120,
    y: 330,
  },
  {
    ...makeNode("end", []),
    id: "node-end",
    title: "End call",
    stepNumber: 3,
    prompt: "# MAIN ACTION POINT AT THIS STAGE: Confirm follow-up details, thank the caller and end the call politely.",
    x: 120,
    y: 620,
  },
];

export const DEFAULT_EDGES: FlowEdge[] = [
  { id: "edge-1", from: "node-start", to: "node-agent", label: "Caller explains what they need" },
  { id: "edge-2", from: "node-start", to: "node-end", label: "Caller has nothing else" },
  { id: "edge-3", from: "node-agent", to: "node-end", label: "Questions answered" },
];

type CardData = {
  node: FlowNode;
  active: boolean;
  visited: boolean;
  readOnly: boolean;
  issues: FlowIssue[];
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onTestFrom?: (id: string) => void;
};
type CardNode = Node<CardData, "card">;
type LabeledEdgeData = { label: string; onPath: boolean; onEdit: (id: string) => void; readOnly: boolean };
type LabeledEdgeT = Edge<LabeledEdgeData, "labeled">;

// ---------- Node card ----------
const FlowCard = memo(function FlowCard({ data, selected }: NodeProps<CardNode>) {
  const { node, active, visited, readOnly } = data;
  const t = NODE_TYPES[node.type];
  const hasError = data.issues.some((i) => i.level === "error");
  return (
    <div
      onDoubleClick={() => !readOnly && data.onEdit(node.id)}
      style={{ width: NODE_WIDTH }}
      className={cn(
        "group relative rounded-lg border bg-card text-stone-900 shadow-sm transition-shadow ",
        t.border,
        selected && "ring-2 ring-stone-900/70",
        active && "ring-2 ring-stone-300 shadow-[0_0_0_6px_rgba(168,85,247,0.15)]",
        !active && visited && "ring-1 ring-stone-300"
      )}
    >
      {node.type !== "start" && node.type !== "global" && (
        <Handle type="target" position={Position.Top} className="!h-3 !w-3 !border-2 !border-white !bg-stone-400" />
      )}
      <div className="flex items-center justify-between gap-2 px-3.5 pt-3">
        <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium", t.badge)}>
          <span className={cn("h-1.5 w-1.5 rounded-full", t.dot)} />
          {t.label}
          {node.stepNumber ? <span className="opacity-60">· {node.stepNumber}</span> : null}
        </span>
        <div className="flex items-center gap-1">
          {active && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/5 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> Live
            </span>
          )}
          {data.issues.length > 0 && (
            <span title={data.issues.map((i) => i.message).join("\n")}>
              <AlertTriangle className={cn("h-3.5 w-3.5", hasError ? "text-rose-500" : "text-amber-500")} />
            </span>
          )}
        </div>
      </div>
      <p className="truncate px-3.5 pt-2 text-sm font-semibold" title={node.title}>
        {node.title}
      </p>
      <p className="mx-3.5 mt-2 line-clamp-3 min-h-[3.6em] rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 font-mono text-[11px] leading-relaxed text-stone-600 ">
        {node.prompt || <span className="italic opacity-60">No instructions yet</span>}
      </p>
      <div className="mt-2.5 flex items-center justify-between border-t border-stone-200 px-2 py-1.5">
        <span className="px-1.5 font-mono text-[10px] text-stone-400">{t.description}</span>
        {!readOnly && (
          <div className="flex items-center opacity-70 transition-opacity group-hover:opacity-100">
            {data.onTestFrom && node.type !== "global" && (
              <IconAction label="Test from this step" onClick={() => data.onTestFrom!(node.id)}>
                <FlaskConical className="h-3.5 w-3.5" />
              </IconAction>
            )}
            <IconAction label="Duplicate" onClick={() => data.onDuplicate(node.id)}>
              <Copy className="h-3.5 w-3.5" />
            </IconAction>
            <IconAction label="Delete" onClick={() => data.onDelete(node.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconAction>
            <IconAction label="Edit" onClick={() => data.onEdit(node.id)}>
              <Pencil className="h-3.5 w-3.5" />
            </IconAction>
          </div>
        )}
      </div>
      {node.type !== "end" && node.type !== "global" && (
        <Handle type="source" position={Position.Bottom} className="!h-3 !w-3 !border-2 !border-white !bg-primary" />
      )}
    </div>
  );
});

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          className="nodrag grid h-7 w-7 place-items-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 "
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

// ---------- Edge with a clickable condition label ----------
function LabeledEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, data, selected }: EdgeProps<LabeledEdgeT>) {
  const [path, labelX, labelY] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });
  const onPath = !!data?.onPath;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          strokeWidth: onPath || selected ? 2.25 : 1.5,
          stroke: onPath ? "#78716c" : selected ? "#71717a" : "#a1a1aa",
          strokeDasharray: "6 5",
          animation: onPath ? "cb-dash 1s linear infinite" : undefined,
        }}
      />
      <EdgeLabelRenderer>
        <button
          type="button"
          onClick={() => !data?.readOnly && data?.onEdit(id)}
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          className={cn(
            "nodrag nopan pointer-events-auto absolute max-w-[200px] truncate rounded-full border px-2.5 py-0.5 font-mono text-[11px] shadow-sm transition-colors",
            data?.label
              ? "border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 "
              : "border-dashed border-stone-400 bg-card text-stone-500",
            onPath && "border-stone-300 bg-stone-100 text-stone-700 ",
            selected && "ring-2 ring-stone-400"
          )}
          title={data?.label || "Add a condition"}
        >
          {data?.label || "+ condition"}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = { card: FlowCard };
const edgeTypes = { labeled: LabeledEdge };

interface CallFlowCanvasProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** `record: false` for intermediate states (mid-drag) that shouldn't become undo steps. */
  onChange: (nodes: FlowNode[], edges: FlowEdge[], opts?: { record?: boolean }) => void;
  activeNodeId?: string | null;
  visitedNodeIds?: string[];
  readOnly?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onOpenSettings?: () => void;
  onTestFromNode?: (nodeId: string) => void;
  agentName?: string;
  className?: string;
  /** Change this when the canvas is resized from outside (e.g. a side panel opens) to re-fit the view. */
  refitKey?: string | number;
}

export function CallFlowCanvas(props: CallFlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <TooltipProvider delayDuration={300}>
        <FlowCanvasInner {...props} />
      </TooltipProvider>
    </ReactFlowProvider>
  );
}

function FlowCanvasInner({
  nodes,
  edges,
  onChange,
  activeNodeId = null,
  visitedNodeIds = [],
  readOnly = false,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenSettings,
  onTestFromNode,
  refitKey,
  agentName,
  className,
}: CallFlowCanvasProps) {
  const rf = useReactFlow();
  useEffect(() => {
    if (refitKey === undefined) return;
    const t = setTimeout(() => rf.fitView({ padding: 0.15, duration: 250 }), 60);
    return () => clearTimeout(t);
  }, [refitKey, rf]);
  const [selectedNodes, setSelectedNodes] = useState<Set<string>>(new Set());
  const [selectedEdges, setSelectedEdges] = useState<Set<string>>(new Set());
  const [sizes, setSizes] = useState<Record<string, { width: number; height: number }>>({});
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
  const [showIssues, setShowIssues] = useState(false);

  const issues = useMemo(() => validateFlow(nodes, edges), [nodes, edges]);
  const issuesByNode = useMemo(() => {
    const m: Record<string, FlowIssue[]> = {};
    issues.forEach((i) => {
      if (i.nodeId) (m[i.nodeId] ||= []).push(i);
    });
    return m;
  }, [issues]);
  const visited = useMemo(() => new Set(visitedNodeIds), [visitedNodeIds]);
  // Connections walked during the current test (between consecutive visited nodes).
  const pathEdges = useMemo(() => {
    const s = new Set<string>();
    for (let i = 1; i < visitedNodeIds.length; i++) {
      const e = edges.find((x) => x.from === visitedNodeIds[i - 1] && x.to === visitedNodeIds[i]);
      if (e) s.add(e.id);
    }
    return s;
  }, [visitedNodeIds, edges]);

  const deleteNode = useCallback(
    (id: string) => onChange(nodes.filter((n) => n.id !== id), edges.filter((e) => e.from !== id && e.to !== id)),
    [nodes, edges, onChange]
  );
  const duplicateNode = useCallback(
    (id: string) => {
      const src = nodes.find((n) => n.id === id);
      if (!src) return;
      const copy = { ...makeNode(src.type === "start" ? "agent" : src.type, nodes, { x: src.x + 40, y: src.y + 40 }), title: `${src.title} (copy)`, prompt: src.prompt };
      onChange([...nodes, copy], edges);
    },
    [nodes, edges, onChange]
  );

  const rfNodes: CardNode[] = useMemo(
    () =>
      nodes.map((n) => ({
        id: n.id,
        type: "card" as const,
        position: { x: n.x, y: n.y },
        selected: selectedNodes.has(n.id),
        draggable: !readOnly,
        ...(sizes[n.id] ? { measured: sizes[n.id] } : {}),
        data: {
          node: n,
          active: n.id === activeNodeId,
          visited: visited.has(n.id),
          readOnly,
          issues: issuesByNode[n.id] || [],
          onEdit: setEditingNodeId,
          onDuplicate: duplicateNode,
          onDelete: deleteNode,
          onTestFrom: onTestFromNode,
        },
      })),
    [nodes, selectedNodes, sizes, activeNodeId, visited, readOnly, issuesByNode, duplicateNode, deleteNode, onTestFromNode]
  );
  const rfEdges: LabeledEdgeT[] = useMemo(
    () =>
      edges.map((e) => ({
        id: e.id,
        source: e.from,
        target: e.to,
        type: "labeled" as const,
        selected: selectedEdges.has(e.id),
        markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: pathEdges.has(e.id) ? "#78716c" : "#a1a1aa" },
        data: { label: e.label || "", onPath: pathEdges.has(e.id), onEdit: setEditingEdgeId, readOnly },
      })),
    [edges, selectedEdges, pathEdges, readOnly]
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<CardNode>[]) => {
      let next = nodes;
      let nextEdges = edges;
      let changed = false;
      let record = true;
      const newSizes: Record<string, { width: number; height: number }> = {};
      const sel = new Set(selectedNodes);
      let selChanged = false;
      for (const c of changes) {
        if (c.type === "dimensions" && c.dimensions) newSizes[c.id] = c.dimensions;
        else if (c.type === "position" && c.position) {
          const pos = c.position;
          next = next.map((n) => (n.id === c.id ? { ...n, x: Math.round(pos.x), y: Math.round(pos.y) } : n));
          changed = true;
          if (c.dragging) record = false;
        } else if (c.type === "select") {
          if (c.selected) sel.add(c.id);
          else sel.delete(c.id);
          selChanged = true;
        } else if (c.type === "remove" && !readOnly) {
          next = next.filter((n) => n.id !== c.id);
          nextEdges = nextEdges.filter((e) => e.from !== c.id && e.to !== c.id);
          changed = true;
        }
      }
      if (Object.keys(newSizes).length) setSizes((s) => ({ ...s, ...newSizes }));
      if (selChanged) setSelectedNodes(sel);
      if (changed) onChange(next, nextEdges, { record });
    },
    [nodes, edges, selectedNodes, readOnly, onChange]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<LabeledEdgeT>[]) => {
      const sel = new Set(selectedEdges);
      let next = edges;
      let changed = false;
      for (const c of changes) {
        if (c.type === "select") {
          if (c.selected) sel.add(c.id);
          else sel.delete(c.id);
        } else if (c.type === "remove" && !readOnly) {
          next = next.filter((e) => e.id !== c.id);
          changed = true;
        }
      }
      setSelectedEdges(sel);
      if (changed) onChange(nodes, next);
    },
    [edges, nodes, selectedEdges, readOnly, onChange]
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target || c.source === c.target) return;
      if (edges.some((e) => e.from === c.source && e.to === c.target)) return;
      const id = `edge-${Date.now().toString(36)}`;
      onChange(nodes, [...edges, { id, from: c.source, to: c.target, label: "" }]);
      setEditingEdgeId(id); // ask for the condition right away
    },
    [nodes, edges, onChange]
  );

  const addNode = (type: FlowNodeType) => {
    const center = rf.screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    const n = makeNode(type, nodes, { x: center.x - NODE_WIDTH / 2, y: center.y - 80 });
    onChange([...nodes, n], edges);
    setTimeout(() => rf.fitView({ nodes: [{ id: n.id }], duration: 400, maxZoom: 1 }), 50);
  };

  const tidy = () => {
    onChange(autoLayout(nodes, edges, sizes), edges);
    setTimeout(() => rf.fitView({ duration: 500, padding: 0.15 }), 60);
  };

  // Follow the conversation: keep the live node in view during a test.
  useEffect(() => {
    if (activeNodeId) rf.fitView({ nodes: [{ id: activeNodeId }], duration: 500, maxZoom: Math.max(rf.getZoom(), 0.7), minZoom: 0.5 });
  }, [activeNodeId, rf]);

  const editingNode = nodes.find((n) => n.id === editingNodeId) || null;
  const editingEdge = edges.find((e) => e.id === editingEdgeId) || null;
  const errors = issues.filter((i) => i.level === "error").length;

  return (
    <div className={cn("relative h-full min-h-[560px] w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-50 ", className)}>
      <style>{`@keyframes cb-dash { to { stroke-dashoffset: -22; } }`}</style>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={readOnly ? undefined : onConnect}
        isValidConnection={(c) => c.source !== c.target && nodes.find((n) => n.id === c.target)?.type !== "global"}
        colorMode="light"
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={1.75}
        deleteKeyCode={readOnly ? null : ["Delete", "Backspace"]}
        multiSelectionKeyCode={["Meta", "Shift"]}
        proOptions={{ hideAttribution: true }}
        nodesConnectable={!readOnly}
        className="!bg-transparent"
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} className="opacity-60" />
        <MiniMap
          pannable
          zoomable
          nodeStrokeWidth={3}
          style={{ width: 150, height: 100 }}
          nodeColor={(n) => ({ start: "#10b981", agent: "#3b82f6", global: "#f59e0b", end: "#f43f5e" })[(n.data as CardData).node.type]}
          className="!rounded-lg !border !border-stone-200"
        />
        <Controls showInteractive={false} className="!rounded-lg !shadow-sm" />

        <Panel position="top-left" className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border border-stone-200 bg-card px-3 py-1.5 font-mono text-xs text-stone-600 shadow-sm ">
            Flow: {agentName || "Untitled agent"}
          </span>
          <button
            type="button"
            onClick={() => setShowIssues((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-sm",
              issues.length === 0
                ? "border-emerald-500/30 bg-emerald-50 text-emerald-700 "
                : errors
                  ? "border-rose-500/40 bg-rose-50 text-rose-700 "
                  : "border-amber-500/40 bg-amber-50 text-amber-800 "
            )}
          >
            {issues.length === 0 ? (
              "✓ No problems"
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5" /> {issues.length} to check
              </>
            )}
          </button>
        </Panel>

        {!readOnly && (
          <Panel position="top-right" className="flex items-center gap-1 rounded-lg border border-stone-200 bg-card p-1 shadow-sm ">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="h-8 gap-1.5 bg-primary text-xs text-white hover:bg-primary/85">
                  <Plus className="h-3.5 w-3.5" /> Add step
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="text-xs">Add a node</DropdownMenuLabel>
                {(["agent", "end", "global", "start"] as FlowNodeType[]).map((t) => (
                  <DropdownMenuItem key={t} disabled={t === "start" && nodes.some((n) => n.type === "start")} onClick={() => addNode(t)} className="flex-col items-start gap-0">
                    <span className="flex items-center gap-2 text-xs font-medium">
                      <span className={cn("h-2 w-2 rounded-full", NODE_TYPES[t].dot)} /> {NODE_TYPES[t].label}
                    </span>
                    <span className="pl-4 text-[11px] text-stone-500">{NODE_TYPES[t].description}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <ToolbarButton label="Tidy layout" onClick={tidy}>
              <LayoutGrid className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Fit to screen" onClick={() => rf.fitView({ duration: 400, padding: 0.15 })}>
              <Maximize className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Undo (⌘Z)" onClick={() => onUndo?.()} disabled={!canUndo}>
              <Undo2 className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton label="Redo (⇧⌘Z)" onClick={() => onRedo?.()} disabled={!canRedo}>
              <Redo2 className="h-4 w-4" />
            </ToolbarButton>
            {onOpenSettings && (
              <ToolbarButton label="Agent settings" onClick={onOpenSettings}>
                <Settings className="h-4 w-4" />
              </ToolbarButton>
            )}
          </Panel>
        )}

        {showIssues && issues.length > 0 && (
          <Panel position="top-left" className="!top-12 w-80 rounded-lg border border-stone-200 bg-card p-3 shadow-lg ">
            <p className="mb-2 text-xs font-semibold">Things to check before testing</p>
            <ul className="max-h-64 space-y-1.5 overflow-y-auto">
              {issues.map((i, k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => {
                      if (i.nodeId) rf.fitView({ nodes: [{ id: i.nodeId }], duration: 400, maxZoom: 1.1 });
                      if (i.edgeId) setEditingEdgeId(i.edgeId);
                    }}
                    className="flex w-full gap-2 rounded-md p-1.5 text-left text-xs hover:bg-stone-100"
                  >
                    <AlertTriangle className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", i.level === "error" ? "text-rose-500" : "text-amber-500")} />
                    <span>{i.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {nodes.length === 0 && (
          <Panel position="top-center" className="!top-1/3 rounded-lg border border-dashed border-stone-300 bg-card/80 p-6 text-center ">
            <p className="text-sm font-medium">This flow is empty</p>
            <p className="mt-1 text-xs text-stone-500">Add a Start node to begin.</p>
            {!readOnly && (
              <Button size="sm" className="mt-3" onClick={() => addNode("start")}>
                Add Start node
              </Button>
            )}
          </Panel>
        )}
      </ReactFlow>

      <NodeEditor
        node={editingNode}
        nodes={nodes}
        edges={edges}
        onClose={() => setEditingNodeId(null)}
        onSave={(node, nodeEdges) => {
          const others = edges.filter((e) => e.from !== node.id);
          onChange(
            nodes.map((n) => (n.id === node.id ? node : n)),
            [...others, ...nodeEdges]
          );
          setEditingNodeId(null);
        }}
        onDelete={(id) => {
          deleteNode(id);
          setEditingNodeId(null);
        }}
      />
      <EdgeEditor
        edge={editingEdge}
        nodes={nodes}
        onClose={() => setEditingEdgeId(null)}
        onSave={(edge) => {
          onChange(nodes, edges.map((e) => (e.id === edge.id ? edge : e)));
          setEditingEdgeId(null);
        }}
        onDelete={(id) => {
          onChange(nodes, edges.filter((e) => e.id !== id));
          setEditingEdgeId(null);
        }}
      />
    </div>
  );
}

function ToolbarButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={label} onClick={onClick} disabled={disabled} className="h-8 w-8">
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

// ---------- Node editor ----------
function NodeEditor({
  node,
  nodes,
  edges,
  onClose,
  onSave,
  onDelete,
}: {
  node: FlowNode | null;
  nodes: FlowNode[];
  edges: FlowEdge[];
  onClose: () => void;
  onSave: (node: FlowNode, outgoing: FlowEdge[]) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState<FlowNode | null>(null);
  const [outgoing, setOutgoing] = useState<FlowEdge[]>([]);
  const nodeId = node?.id;
  useEffect(() => {
    if (node) {
      setDraft(normalizeNode(node, 0));
      setOutgoing(edges.filter((e) => e.from === node.id));
    }
    // Re-seed only when a different node is opened, not on every canvas change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId]);
  if (!node || !draft) return null;
  const targets = nodes.filter((n) => n.id !== node.id && n.type !== "global");
  const canConnect = draft.type !== "end" && draft.type !== "global";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit step</DialogTitle>
          <DialogDescription>These instructions become part of the agent&apos;s prompt on every call.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_180px_90px]">
            <div className="grid gap-1.5">
              <Label htmlFor="node-title">Name</Label>
              <Input id="node-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div className="grid gap-1.5">
              <Label>Type</Label>
              <Select value={draft.type} onValueChange={(v) => setDraft(withType(draft, v as FlowNodeType))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(NODE_TYPES) as FlowNodeType[]).map((t) => (
                    <SelectItem key={t} value={t} disabled={t === "start" && node.type !== "start" && nodes.some((n) => n.type === "start")}>
                      {NODE_TYPES[t].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="node-step">Step #</Label>
              <Input
                id="node-step"
                type="number"
                min={0}
                value={draft.stepNumber ?? ""}
                onChange={(e) => setDraft({ ...draft, stepNumber: e.target.value === "" ? undefined : Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="node-prompt">Instructions</Label>
              <span className="text-[11px] text-stone-500">{draft.prompt.length} characters</span>
            </div>
            <Textarea id="node-prompt" value={draft.prompt} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} rows={9} className="font-mono text-xs leading-relaxed" />
          </div>
          {canConnect && (
            <div className="grid gap-2">
              <Label>Where the call goes next</Label>
              {outgoing.length === 0 && <p className="text-xs text-stone-500">No connections yet. Add one, or drag from this node&apos;s bottom handle on the canvas.</p>}
              {outgoing.map((e, i) => (
                <div key={e.id} className="grid grid-cols-[1fr_190px_36px] items-center gap-2">
                  <Input
                    placeholder='Condition, e.g. "Caller wants to book"'
                    value={e.label || ""}
                    onChange={(ev) => setOutgoing(outgoing.map((x, k) => (k === i ? { ...x, label: ev.target.value } : x)))}
                  />
                  <Select value={e.to} onValueChange={(v) => setOutgoing(outgoing.map((x, k) => (k === i ? { ...x, to: v } : x)))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {targets.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove connection" onClick={() => setOutgoing(outgoing.filter((_, k) => k !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {targets.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => setOutgoing([...outgoing, { id: `edge-${Date.now().toString(36)}`, from: node.id, to: targets[0].id, label: "" }])}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add connection
                </Button>
              )}
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="ghost" className="text-rose-600 hover:text-rose-700" onClick={() => confirm(`Delete "${node.title}" and its connections?`) && onDelete(node.id)}>
            <Trash2 className="mr-1.5 h-4 w-4" /> Delete step
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={() => onSave(draft, canConnect ? outgoing : [])}>
              Done
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Connection editor ----------
function EdgeEditor({
  edge,
  nodes,
  onClose,
  onSave,
  onDelete,
}: {
  edge: FlowEdge | null;
  nodes: FlowNode[];
  onClose: () => void;
  onSave: (e: FlowEdge) => void;
  onDelete: (id: string) => void;
}) {
  const [label, setLabel] = useState("");
  const edgeId = edge?.id;
  useEffect(() => {
    setLabel(edge?.label || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edgeId]);
  if (!edge) return null;
  const from = nodes.find((n) => n.id === edge.from)?.title || "?";
  const to = nodes.find((n) => n.id === edge.to)?.title || "?";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connection</DialogTitle>
          <DialogDescription>
            From <strong>{from}</strong> to <strong>{to}</strong>. Describe when the agent should move on.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ ...edge, label: label.trim() });
          }}
          className="grid gap-3"
        >
          <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder='e.g. "Booking details confirmed"' maxLength={200} />
          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" className="text-rose-600 hover:text-rose-700" onClick={() => onDelete(edge.id)}>
              <Trash2 className="mr-1.5 h-4 w-4" /> Remove connection
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
