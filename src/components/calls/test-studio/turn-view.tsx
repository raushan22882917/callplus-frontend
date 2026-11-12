"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Clock, Cpu, Wrench } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import type { TestEvent } from "@/lib/api/endpoints";
import { NODE_TYPES, type FlowNode } from "@/components/calls/flow/flow-model";
import { cn } from "@/lib/utils";

export interface StudioTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  nodeId?: string | null;
  nodeReason?: string;
  tracking?: boolean;
  events?: TestEvent[];
  latencyMs?: number;
  tokens?: number;
  greeting?: boolean;
  interrupted?: boolean;
  ended?: boolean;
  pending?: boolean;
  /** The model never answered. `content` is the reason, not something the agent said. */
  failed?: boolean;
  /** Voice tests: where the time went on this reply (from the gateway). */
  timing?: { waitMs: number; replyMs: number; firstAudioMs: number };
  /** Voice tests: the agent said "one moment" because the reply was slow. */
  filler?: boolean;
}

const fmtMs = (ms?: number) => (ms == null ? "" : ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`);

export function TurnView({ turn, nodes, agentName }: { turn: StudioTurn; nodes: FlowNode[]; agentName?: string }) {
  const node = nodes.find((n) => n.id === turn.nodeId);
  const tools = (turn.events || []).filter((e) => e.type === "tool") as Extract<TestEvent, { type: "tool" }>[];
  const modes = Object.fromEntries((turn.events || []).filter((e) => e.type === "tool_mode").map((e) => [(e as { name: string }).name, (e as { mode: string }).mode]));
  const slow = (turn.latencyMs || 0) > 4000;

  if (turn.failed)
    return (
      <div className="max-w-[92%] rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[13px] leading-relaxed text-amber-100">
        {turn.content}
        {turn.content.includes("Integrations") ? (
          <Link href="/integrations" className="mt-1 block font-medium text-[var(--link)] hover:underline">
            Open Integrations
          </Link>
        ) : null}
      </div>
    );

  if (turn.role === "user")
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%]">
          <p className="mb-1 text-right text-[12px] font-medium text-stone-400">Caller</p>
          <div className={cn("whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-white ", turn.pending && "opacity-60")}>{turn.content}</div>
        </div>
      </div>
    );

  return (
    <div className="max-w-[92%]">
      <p className="mb-1 text-[12px] font-medium text-stone-400">
        {agentName || "Agent"} {turn.greeting && "· greeting"} {turn.interrupted && "· interrupted"}
      </p>
      <div
        className={cn(
          "whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-stone-200 bg-card px-3.5 py-2 text-sm text-stone-900 ",
          turn.interrupted && "line-through opacity-50",
          turn.pending && "opacity-70"
        )}
      >
        {turn.pending ? (
          <span className="inline-flex items-center gap-2 text-stone-500">
            <Spinner className="h-3.5 w-3.5 animate-spin" /> Thinking…
          </span>
        ) : (
          turn.content || <span className="italic text-stone-400">{turn.greeting ? "No greeting set — the agent waits for the caller to speak first. Add one in Agent settings." : "(no reply)"}</span>
        )}
      </div>
      {!turn.pending && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          {turn.tracking ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-1.5 py-0.5 text-stone-500">
              <Spinner className="h-3 w-3 animate-spin" /> finding step…
            </span>
          ) : node ? (
            <span title={turn.nodeReason} className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5", NODE_TYPES[node.type].badge)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", NODE_TYPES[node.type].dot)} />
              {node.title}
            </span>
          ) : null}
          {turn.latencyMs != null && (
            <span className={cn("inline-flex items-center gap-1 rounded-md border border-stone-200 px-1.5 py-0.5", slow ? "text-amber-600" : "text-stone-500")} title={slow ? "Slow reply — callers notice anything over ~3 seconds." : "Time for the agent to reply"}>
              <Clock className="h-3 w-3" /> {fmtMs(turn.latencyMs)}
            </span>
          )}
          {!!turn.tokens && (
            <span className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-1.5 py-0.5 text-stone-500">
              <Cpu className="h-3 w-3" /> {turn.tokens.toLocaleString()} tokens
            </span>
          )}
          {turn.timing && (
            <span
              className="inline-flex items-center gap-1 rounded-md border border-stone-200 px-1.5 py-0.5 text-stone-500"
              title="After you stopped talking: pause detection wait, then reply text ready, then the agent's voice started"
            >
              wait {fmtMs(turn.timing.waitMs)} · reply {fmtMs(turn.timing.replyMs)} · voice {fmtMs(turn.timing.firstAudioMs)}
            </span>
          )}
          {turn.filler && <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-700">said &ldquo;one moment&rdquo;</span>}
          {turn.ended && <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-rose-600">call ended</span>}
        </div>
      )}
      {turn.nodeReason && !turn.tracking && <p className="mt-1 text-[11px] italic text-stone-400">{turn.nodeReason}</p>}
      {tools.map((t, i) => (
        <ToolCall key={i} call={t} mode={modes[t.name]} />
      ))}
    </div>
  );
}

function ToolCall({ call, mode }: { call: Extract<TestEvent, { type: "tool" }>; mode?: string }) {
  const [open, setOpen] = useState(false);
  const failed = "error" in (call.result || {});
  return (
    <div className="mt-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs ">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left">
        <Wrench className="h-3.5 w-3.5 text-stone-500" />
        <span className="font-mono font-medium">{call.name}</span>
        <span className={cn("rounded px-1.5 py-0.5 text-[10px]", mode?.startsWith("real") ? "bg-blue-500/10 text-blue-600" : "bg-stone-200 text-stone-600 ")}>{mode || "simulated"}</span>
        {failed && <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-600">error</span>}
        <span className="ml-auto text-stone-400">{fmtMs(call.ms)}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 text-stone-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-1.5 border-t border-stone-200 px-2.5 py-2 font-mono text-[11px]">
          <div>
            <p className="text-stone-400">input</p>
            <pre className="whitespace-pre-wrap break-all">{JSON.stringify(call.arguments, null, 2)}</pre>
          </div>
          <div>
            <p className="text-stone-400">result</p>
            <pre className="whitespace-pre-wrap break-all">{JSON.stringify(call.result, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export function turnsToText(turns: StudioTurn[], nodes: FlowNode[], agentName?: string) {
  return turns
    .map((t) => {
      if (t.role === "user") return `Caller: ${t.content}`;
      const node = nodes.find((n) => n.id === t.nodeId);
      const meta = [node && `step: ${node.title}`, t.latencyMs != null && `${fmtMs(t.latencyMs)}`, t.tokens && `${t.tokens} tokens`].filter(Boolean).join(", ");
      const tools = (t.events || []).filter((e) => e.type === "tool").map((e) => `  [tool ${(e as { name: string }).name}] ${JSON.stringify((e as { arguments: unknown }).arguments)}`);
      return [`${agentName || "Agent"}${t.interrupted ? " (interrupted)" : ""}: ${t.content}${meta ? `  (${meta})` : ""}`, ...tools].join("\n");
    })
    .join("\n");
}
