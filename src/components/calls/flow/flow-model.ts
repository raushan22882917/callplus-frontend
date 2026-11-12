// Flow Studio data model: node types, styling, validation and auto-layout.
// The saved shape ({nodes, edges} with x/y on each node) is unchanged, so flows
// saved before this redesign load as-is.
import dagre from "@dagrejs/dagre"

export type FlowNodeType = "start" | "agent" | "global" | "end"

export interface FlowNode {
  id: string
  type: FlowNodeType
  title: string
  stepNumber?: number
  prompt: string
  x: number
  y: number
  // Legacy styling fields, still written so older clients render saved flows.
  badgeText: string
  badgeBg: string
  badgeColor: string
  borderColor: string
}

export interface FlowEdge {
  id: string
  from: string
  to: string
  label?: string
}

export const NODE_WIDTH = 300
export const NODE_HEIGHT = 168

export const NODE_TYPES: Record<
  FlowNodeType,
  { label: string; description: string; badge: string; border: string; dot: string; legacy: Pick<FlowNode, "badgeText" | "badgeBg" | "badgeColor" | "borderColor"> }
> = {
  start: {
    label: "Start",
    description: "Where every call begins",
    badge: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30",
    border: "border-emerald-500/40",
    dot: "bg-emerald-500",
    legacy: { badgeText: "Start Node", badgeBg: "bg-emerald-500/10", badgeColor: "text-emerald-500 border-emerald-500/20", borderColor: "border-emerald-500/30" },
  },
  agent: {
    label: "Agent step",
    description: "A stage of the conversation",
    badge: "bg-blue-500/10 text-blue-600 border-blue-500/30",
    border: "border-blue-500/40",
    dot: "bg-blue-500",
    legacy: { badgeText: "Agent Node", badgeBg: "bg-blue-500/10", badgeColor: "text-blue-500 border-blue-500/20", borderColor: "border-blue-500/30" },
  },
  global: {
    label: "Global",
    description: "Rules that apply at every step",
    badge: "bg-amber-500/10 text-amber-600 border-amber-500/30",
    border: "border-amber-500/40",
    dot: "bg-amber-500",
    legacy: { badgeText: "Global Node", badgeBg: "bg-amber-500/10", badgeColor: "text-amber-500 border-amber-500/20", borderColor: "border-amber-500/30" },
  },
  end: {
    label: "End",
    description: "How the call wraps up",
    badge: "bg-rose-500/10 text-rose-600 border-rose-500/30",
    border: "border-rose-500/40",
    dot: "bg-rose-500",
    legacy: { badgeText: "End Node", badgeBg: "bg-rose-500/10", badgeColor: "text-rose-500 border-rose-500/20", borderColor: "border-rose-500/30" },
  },
}

const PROMPTS: Record<FlowNodeType, string> = {
  start: "# MAIN ACTION POINT AT THIS STAGE: Greet the caller, say who you are and which company you represent, and ask how you can help.",
  agent: "# MAIN ACTION POINT AT THIS STEP: Describe what the agent should find out or do here, and when it is done.",
  global: "# OVERALL GOAL: Rules, tone and facts that apply throughout the call.",
  end: "# MAIN ACTION POINT AT THIS STAGE: Confirm next steps, thank the caller and end the call politely.",
}

export function makeNode(type: FlowNodeType, existing: FlowNode[], at?: { x: number; y: number }): FlowNode {
  const n = existing.filter((x) => x.type === type).length + 1
  const step = Math.max(0, ...existing.map((x) => x.stepNumber ?? 0)) + 1
  return {
    id: `node-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    title: type === "agent" ? `Agent step ${n}` : `${NODE_TYPES[type].label}${n > 1 ? ` ${n}` : ""}`,
    stepNumber: type === "global" ? 0 : step,
    prompt: PROMPTS[type],
    x: Math.round(at?.x ?? 80),
    y: Math.round(at?.y ?? 80),
    ...NODE_TYPES[type].legacy,
  }
}

// Fills in anything missing on a saved/legacy node and keeps styling consistent with its type.
export function normalizeNode(raw: Partial<FlowNode> & { id: string }, i: number): FlowNode {
  const type: FlowNodeType = (["start", "agent", "global", "end"] as const).includes(raw.type as FlowNodeType) ? (raw.type as FlowNodeType) : "agent"
  return {
    id: raw.id,
    type,
    title: raw.title || `Step ${i + 1}`,
    stepNumber: raw.stepNumber,
    prompt: raw.prompt || "",
    x: Number.isFinite(raw.x) ? Number(raw.x) : 80 + (i % 3) * 360,
    y: Number.isFinite(raw.y) ? Number(raw.y) : 80 + Math.floor(i / 3) * 240,
    ...NODE_TYPES[type].legacy,
  }
}

export const withType = (n: FlowNode, type: FlowNodeType): FlowNode => ({ ...n, type, ...NODE_TYPES[type].legacy })

// ---------- Validation ----------
export type FlowIssue = { level: "error" | "warning"; message: string; nodeId?: string; edgeId?: string }

export function validateFlow(nodes: FlowNode[], edges: FlowEdge[]): FlowIssue[] {
  const issues: FlowIssue[] = []
  const starts = nodes.filter((n) => n.type === "start")
  if (starts.length === 0) issues.push({ level: "error", message: "There's no Start node — calls won't know where to begin." })
  if (starts.length > 1) starts.slice(1).forEach((n) => issues.push({ level: "error", message: `More than one Start node ("${n.title}").`, nodeId: n.id }))
  const ids = new Set(nodes.map((n) => n.id))
  edges.forEach((e) => {
    if (!ids.has(e.from) || !ids.has(e.to)) issues.push({ level: "error", message: "A connection points to a node that no longer exists.", edgeId: e.id })
    else if (!e.label?.trim()) issues.push({ level: "warning", message: "A connection has no condition — the agent won't know when to take it.", edgeId: e.id })
  })
  // Reachable from start (global nodes apply everywhere, so they're exempt).
  if (starts[0]) {
    const seen = new Set([starts[0].id])
    const queue = [starts[0].id]
    while (queue.length) {
      const id = queue.shift()!
      edges.filter((e) => e.from === id).forEach((e) => !seen.has(e.to) && (seen.add(e.to), queue.push(e.to)))
    }
    nodes.filter((n) => n.type !== "global" && !seen.has(n.id)).forEach((n) => issues.push({ level: "warning", message: `"${n.title}" can't be reached from the Start node.`, nodeId: n.id }))
  }
  nodes.forEach((n) => {
    if (!n.prompt.trim()) issues.push({ level: "warning", message: `"${n.title}" has no instructions.`, nodeId: n.id })
    const out = edges.filter((e) => e.from === n.id)
    if ((n.type === "agent" || n.type === "start") && out.length === 0 && nodes.some((x) => x.type === "end"))
      issues.push({ level: "warning", message: `"${n.title}" has no way forward (no outgoing connection).`, nodeId: n.id })
    if (n.type === "end" && out.length > 0) issues.push({ level: "warning", message: `End node "${n.title}" has outgoing connections.`, nodeId: n.id })
    if (n.type === "global" && edges.some((e) => e.from === n.id || e.to === n.id))
      issues.push({ level: "warning", message: `Global node "${n.title}" applies everywhere and doesn't need connections.`, nodeId: n.id })
  })
  return issues
}

// ---------- Auto-layout (top to bottom; global nodes in a column on the left) ----------
export function autoLayout(nodes: FlowNode[], edges: FlowEdge[], sizes: Record<string, { width: number; height: number }> = {}): FlowNode[] {
  const size = (id: string) => sizes[id] || { width: NODE_WIDTH, height: NODE_HEIGHT }
  const g = new dagre.graphlib.Graph()
  g.setGraph({ rankdir: "TB", nodesep: 80, ranksep: 110, marginx: 40, marginy: 40 })
  g.setDefaultEdgeLabel(() => ({}))
  const flowNodes = nodes.filter((n) => n.type !== "global")
  flowNodes.forEach((n) => g.setNode(n.id, size(n.id)))
  edges.forEach((e) => {
    if (g.hasNode(e.from) && g.hasNode(e.to) && e.from !== e.to) g.setEdge(e.from, e.to, { width: 160, height: 28, labelpos: "c" })
  })
  dagre.layout(g)
  const placed = new Map<string, { x: number; y: number }>()
  let minX = Infinity
  flowNodes.forEach((n) => {
    const p = g.node(n.id)
    const { width, height } = size(n.id)
    placed.set(n.id, { x: Math.round(p.x - width / 2), y: Math.round(p.y - height / 2) })
    minX = Math.min(minX, p.x - width / 2)
  })
  const globals = nodes.filter((n) => n.type === "global")
  const left = (Number.isFinite(minX) ? minX : 40) - NODE_WIDTH - 120
  let y = 40
  globals.forEach((n) => {
    placed.set(n.id, { x: Math.round(left), y })
    y += size(n.id).height + 40
  })
  return nodes.map((n) => ({ ...n, ...(placed.get(n.id) || {}) }))
}
