"use client";

import { useCallback, useRef, useState } from "react";
import type { FlowEdge, FlowNode } from "./flow-model";

type Snapshot = { nodes: FlowNode[]; edges: FlowEdge[] };
const LIMIT = 100;
const key = (s: Snapshot) => JSON.stringify(s);

// Canvas state with undo/redo and "unsaved changes" tracking. A drag reports many
// intermediate positions (record: false); they collapse into a single undo step.
// History lives in refs and is updated outside setState updaters, so React's
// double-invoked updaters (Strict Mode) can't pop two steps at once.
export function useFlowHistory(initial: Snapshot) {
  const [state, setState] = useState<Snapshot>(initial);
  const current = useRef<Snapshot>(initial);
  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const pendingBase = useRef<Snapshot | null>(null);
  const savedKey = useRef(key(initial));
  const [, bump] = useState(0);

  const commit = useCallback((s: Snapshot) => {
    current.current = s;
    setState(s);
  }, []);

  const set = useCallback(
    (nodes: FlowNode[], edges: FlowEdge[], opts?: { record?: boolean }) => {
      const prev = current.current;
      const next = { nodes, edges };
      if (opts?.record === false) {
        if (!pendingBase.current) pendingBase.current = prev;
      } else {
        const base = pendingBase.current || prev;
        pendingBase.current = null;
        if (key(base) !== key(next)) {
          past.current = [...past.current.slice(-(LIMIT - 1)), base];
          future.current = [];
        }
      }
      commit(next);
    },
    [commit]
  );

  const undo = useCallback(() => {
    const p = past.current.pop();
    if (!p) return;
    pendingBase.current = null;
    future.current = [current.current, ...future.current];
    commit(p);
  }, [commit]);

  const redo = useCallback(() => {
    const [f, ...rest] = future.current;
    if (!f) return;
    future.current = rest;
    past.current = [...past.current, current.current];
    commit(f);
  }, [commit]);

  // Replace everything (loading a saved flow) and treat it as the saved state.
  const reset = useCallback(
    (s: Snapshot) => {
      past.current = [];
      future.current = [];
      pendingBase.current = null;
      savedKey.current = key(s);
      commit(s);
    },
    [commit]
  );

  const markSaved = useCallback((s: Snapshot) => {
    savedKey.current = key(s);
    bump((n) => n + 1);
  }, []);

  return {
    nodes: state.nodes,
    edges: state.edges,
    set,
    undo,
    redo,
    reset,
    markSaved,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    dirty: key(state) !== savedKey.current,
  };
}
