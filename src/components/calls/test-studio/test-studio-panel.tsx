"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Copy, Download, FlaskConical, History, Maximize2, MessageSquare, Mic, MicOff, Minimize2, Phone, PhoneOff, RotateCcw, Send, Settings2, X } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { apiCreateTestSession, apiTestTrack, apiTestTurn, type TestEvent, type TestMessage, type TestVariables } from "@/lib/api/endpoints";
import type { ApiErrorLike } from "@/lib/api/client";
import type { AIAgent } from "@/lib/types/api";
import type { FlowEdge, FlowNode } from "@/components/calls/flow/flow-model";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TurnView, turnsToText, type StudioTurn } from "./turn-view";
import { BrowserVoiceCall } from "./voice-client";
import { HistoryTab, ScenariosTab } from "./scenarios";

type Tab = "chat" | "voice" | "scenarios" | "history";
const errText = (e: unknown) => (e as ApiErrorLike)?.response?.data?.detail || (e as Error)?.message || "Please try again.";
const uid = () => Math.random().toString(36).slice(2, 10);
const tokensOf = (events?: TestEvent[], usage?: { total_tokens?: number }) =>
  usage?.total_tokens || (events || []).reduce((a, e) => a + (e.type === "llm" ? Number(e.usage?.total_tokens || 0) : 0), 0) || undefined;
const toMessages = (turns: StudioTurn[]): TestMessage[] =>
  turns.filter((t) => !t.pending && !t.interrupted && !t.failed && t.content).map((t) => ({ role: t.role, content: t.content }));

export interface TestStudioPanelProps {
  agentId: string;
  agent?: AIAgent;
  nodes: FlowNode[];
  edges: FlowEdge[];
  dirty: boolean;
  startNodeId: string | null;
  onStartNodeChange: (id: string | null) => void;
  onNodeActivity: (active: string | null, visited: string[]) => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  onClose: () => void;
}

export function TestStudioPanel(props: TestStudioPanelProps) {
  const { agentId, agent, nodes, edges, dirty, startNodeId, onStartNodeChange, onNodeActivity, expanded, onToggleExpanded, onClose } = props;
  const [tab, setTab] = useState<Tab>("chat");
  const [setupOpen, setSetupOpen] = useState(false);
  const [vars, setVars] = useState<{ caller_name: string; caller_phone: string; customer: string }>({ caller_name: "", caller_phone: "", customer: "" });
  const [phoneStyle, setPhoneStyle] = useState(true);

  const variables = (): TestVariables | undefined => {
    const v: TestVariables = {};
    if (vars.caller_name.trim()) v.caller_name = vars.caller_name.trim();
    if (vars.caller_phone.trim()) v.caller_phone = vars.caller_phone.trim();
    if (vars.customer.trim()) {
      try {
        v.customer = JSON.parse(vars.customer);
      } catch {
        v.customer = { notes: vars.customer.trim() };
      }
    }
    return Object.keys(v).length ? v : undefined;
  };
  const startNode = nodes.find((n) => n.id === startNodeId);
  const flowNodes = nodes.filter((n) => n.type !== "global" && n.type !== "end");

  const TABS: { id: Tab; label: string; icon: typeof MessageSquare }[] = [
    { id: "chat", label: "Chat", icon: MessageSquare },
    { id: "voice", label: "Voice", icon: Phone },
    { id: "scenarios", label: "Scenarios", icon: FlaskConical },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <aside className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-card shadow-sm ">
      <header className="flex items-center gap-2 border-b border-stone-200 px-3 py-2">
        <FlaskConical className="h-4 w-4 text-stone-500" />
        <h2 className="text-sm font-semibold">Test Studio</h2>
        {dirty && <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600">testing unsaved changes</span>}
        <div className="ml-auto flex items-center">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onToggleExpanded} aria-label={expanded ? "Shrink panel" : "Expand panel"}>
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onClose} aria-label="Close Test Studio">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <nav className="flex gap-1 border-b border-stone-200 px-2 py-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              tab === t.id ? "bg-stone-900/5 text-stone-700" : "text-stone-500 hover:bg-stone-100 hover:text-stone-800 "
            )}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </nav>

      {(tab === "chat" || tab === "voice") && (
        <div className="border-b border-stone-200">
          <button type="button" onClick={() => setSetupOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-stone-600">
            <Settings2 className="h-3.5 w-3.5" />
            <span className="font-medium">Test setup</span>
            <span className="truncate text-stone-400">
              · starts at {startNode ? startNode.title : "Start"}
              {vars.caller_name && ` · ${vars.caller_name}`}
              {tab === "chat" && (phoneStyle ? " · phone-style" : " · chat-style")}
            </span>
            <ChevronDown className={cn("ml-auto h-3.5 w-3.5 transition-transform", setupOpen && "rotate-180")} />
          </button>
          {setupOpen && (
            <div className="grid gap-3 px-3 pb-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label className="text-xs">Start from step</Label>
                <Select value={startNodeId || "__start"} onValueChange={(v) => onStartNodeChange(v === "__start" ? null : v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__start">Start (normal call)</SelectItem>
                    {flowNodes
                      .filter((n) => n.type !== "start")
                      .map((n) => (
                        <SelectItem key={n.id} value={n.id}>
                          {n.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end justify-between gap-2 rounded-lg border border-stone-200 px-2.5 py-1.5">
                <div>
                  <p className="text-xs font-medium">Phone-style replies</p>
                  <p className="text-[10px] text-stone-500">Short spoken answers, exactly like a call</p>
                </div>
                <Switch checked={tab === "voice" || phoneStyle} disabled={tab === "voice"} onCheckedChange={setPhoneStyle} />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Caller name</Label>
                <Input className="h-8 text-xs" value={vars.caller_name} onChange={(e) => setVars({ ...vars, caller_name: e.target.value })} placeholder="Priya Sharma" />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Caller phone</Label>
                <Input className="h-8 text-xs" value={vars.caller_phone} onChange={(e) => setVars({ ...vars, caller_phone: e.target.value })} placeholder="+91 98765 43210 (default test number)" />
              </div>
              <div className="grid gap-1 sm:col-span-2">
                <Label className="text-xs">Customer record the tools return (JSON or notes)</Label>
                <Textarea rows={2} className="text-xs" value={vars.customer} onChange={(e) => setVars({ ...vars, customer: e.target.value })} placeholder='{"name": "Priya", "plan": "Gold", "last_visit": "2026-09-12"}' />
              </div>
              <p className="text-[10px] text-stone-500 sm:col-span-2">Changes apply when you restart the test. Tools are simulated — nothing real is created, messaged or charged. Knowledge-base search is real (read-only).</p>
            </div>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1">
        {/* Chat and voice stay mounted so switching tabs never drops a live test. */}
        <div className={cn("h-full", tab !== "chat" && "hidden")}>
          <ChatTab agentId={agentId} agent={agent} nodes={nodes} edges={edges} startNodeId={startNodeId} channel={phoneStyle ? "voice" : "chat"} variables={variables} onNodeActivity={onNodeActivity} />
        </div>
        <div className={cn("h-full", tab !== "voice" && "hidden")}>
          <VoiceTab agentId={agentId} agent={agent} nodes={nodes} edges={edges} startNodeId={startNodeId} variables={variables} onNodeActivity={onNodeActivity} />
        </div>
        {tab === "scenarios" && <ScenariosTab agentId={agentId} nodes={nodes} edges={edges} agentName={agent?.name} dirty={dirty} />}
        {tab === "history" && <HistoryTab agentId={agentId} nodes={nodes} agentName={agent?.name} />}
      </div>
    </aside>
  );
}

interface LiveTabProps {
  agentId: string;
  agent?: AIAgent;
  nodes: FlowNode[];
  edges: FlowEdge[];
  startNodeId: string | null;
  variables: () => TestVariables | undefined;
  onNodeActivity: (active: string | null, visited: string[]) => void;
}

// Shared by chat and voice: transcript state plus background step tracking.
function useTranscript({ agentId, nodes, edges, onNodeActivity }: Pick<LiveTabProps, "agentId" | "nodes" | "edges" | "onNodeActivity">) {
  const [turns, setTurns] = useState<StudioTurn[]>([]);
  const turnsRef = useRef<StudioTurn[]>([]);
  const visited = useRef<string[]>([]);
  const flow = useRef({ nodes, edges });
  useEffect(() => {
    flow.current = { nodes, edges };
  }, [nodes, edges]);
  const generation = useRef(0);

  const update = useCallback((fn: (t: StudioTurn[]) => StudioTurn[]) => {
    turnsRef.current = fn(turnsRef.current);
    setTurns(turnsRef.current);
  }, []);
  const patch = useCallback((id: string, p: Partial<StudioTurn>) => update((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t))), [update]);

  const markNode = useCallback(
    (id: string | null | undefined) => {
      if (!id) return;
      if (!visited.current.includes(id)) visited.current = [...visited.current, id];
      onNodeActivity(id, visited.current);
    },
    [onNodeActivity]
  );

  const lastNode = () => [...turnsRef.current].reverse().find((t) => t.nodeId)?.nodeId || null;

  // Which step is the call on now? Runs after the reply is shown so it never slows the agent down.
  const track = useCallback(
    async (turnId: string, previous: string | null) => {
      const gen = generation.current;
      const messages = toMessages(turnsRef.current.slice(0, turnsRef.current.findIndex((t) => t.id === turnId) + 1));
      try {
        const r = await apiTestTrack(agentId, { messages, nodes: flow.current.nodes, edges: flow.current.edges, previous_node_id: previous });
        if (gen !== generation.current) return;
        patch(turnId, { tracking: false, nodeId: r.node_id || previous, nodeReason: r.reason });
        markNode(r.node_id || previous);
      } catch {
        if (gen === generation.current) patch(turnId, { tracking: false, nodeId: previous });
      }
    },
    [agentId, patch, markNode]
  );

  const reset = useCallback(() => {
    generation.current++;
    visited.current = [];
    update(() => []);
    onNodeActivity(null, []);
  }, [update, onNodeActivity]);

  return { turns, turnsRef, update, patch, markNode, lastNode, track, reset, generation };
}

function TranscriptActions({ turns, nodes, agentName, onReset, disabled }: { turns: StudioTurn[]; nodes: FlowNode[]; agentName?: string; onReset: () => void; disabled?: boolean }) {
  const text = () => turnsToText(turns, nodes, agentName);
  return (
    <div className="flex items-center gap-0.5">
      <Button size="icon" variant="ghost" className="h-7 w-7" title="Copy transcript" disabled={!turns.length} onClick={() => navigator.clipboard.writeText(text()).then(() => toast.success("Transcript copied"))}>
        <Copy className="h-3.5 w-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-7 w-7"
        title="Download transcript"
        disabled={!turns.length}
        onClick={() => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([text()], { type: "text/plain" }));
          a.download = `${(agentName || "agent").replace(/\W+/g, "-").toLowerCase()}-test-${new Date().toISOString().slice(0, 16).replace(/:/g, "")}.txt`;
          a.click();
          URL.revokeObjectURL(a.href);
        }}
      >
        <Download className="h-3.5 w-3.5" />
      </Button>
      <Button size="icon" variant="ghost" className="h-7 w-7" title="Restart test" disabled={disabled} onClick={onReset}>
        <RotateCcw className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function useAutoScroll(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [dep]);
  return ref;
}

function ChatTab({ agentId, agent, nodes, edges, startNodeId, channel, variables, onNodeActivity }: LiveTabProps & { channel: "voice" | "chat" }) {
  const t = useTranscript({ agentId, nodes, edges, onNodeActivity });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const scroller = useAutoScroll(t.turns);
  const ended = t.turns.some((x) => x.ended);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const start = async () => {
    t.reset();
    setStarted(true);
    const gen = t.generation.current;
    const id = uid();
    const startId = startNodeId || nodes.find((n) => n.type === "start")?.id || null;
    t.update(() => [{ id, role: "assistant", content: "", pending: true, greeting: true }]);
    setBusy(true);
    try {
      const r = await apiTestTurn(agentId, { messages: [], nodes, edges, channel, variables: variables(), start_node_id: startNodeId });
      if (gen !== t.generation.current) return;
      t.patch(id, { pending: false, content: r.reply, nodeId: r.node_id || startId, greeting: true, latencyMs: r.latency_ms || undefined });
      t.markNode(r.node_id || startId);
    } catch (e) {
      if (gen === t.generation.current) t.update(() => []);
      toast.error("Couldn't start the test", { description: errText(e) });
      setStarted(false);
    } finally {
      if (gen === t.generation.current) setBusy(false);
      inputRef.current?.focus();
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy || ended) return;
    setInput("");
    const gen = t.generation.current;
    const previous = t.lastNode();
    const reply = uid();
    t.update((ts) => [...ts, { id: uid(), role: "user", content: text }, { id: reply, role: "assistant", content: "", pending: true }]);
    setBusy(true);
    try {
      const r = await apiTestTurn(agentId, {
        messages: toMessages(t.turnsRef.current),
        nodes,
        edges,
        channel,
        variables: variables(),
        start_node_id: startNodeId,
        current_node_id: previous,
        prior_tools: t.turnsRef.current.flatMap((x) =>
          (x.events || []).flatMap((e) => (e.type === "tool" ? [{ name: e.name, arguments: e.arguments, result: e.result }] : []))
        ),
      });
      if (gen !== t.generation.current) return;
      t.patch(reply, { pending: false, content: r.reply, events: r.events, latencyMs: r.latency_ms, tokens: tokensOf(r.events, r.usage), ended: r.ended, tracking: true, nodeId: previous });
      void t.track(reply, previous);
      if (r.transfer) toast.info("The agent transferred the call (simulated).");
    } catch (e) {
      if (gen !== t.generation.current) return;
      const message = errText(e);
      t.patch(reply, { pending: false, failed: true, content: message });
      toast.error("The agent didn't reply", { description: message });
    } finally {
      if (gen === t.generation.current) setBusy(false);
      inputRef.current?.focus();
    }
  };

  const totalTokens = t.turns.reduce((a, x) => a + (x.tokens || 0), 0);
  const replies = t.turns.filter((x) => x.role === "assistant" && x.latencyMs && !x.greeting);
  const avg = replies.length ? replies.reduce((a, x) => a + (x.latencyMs || 0), 0) / replies.length : 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-stone-200 px-3 py-1.5 text-[11px] text-stone-500">
        {started ? (
          <span>
            {t.turns.filter((x) => x.role === "user").length} turns{avg ? ` · avg reply ${(avg / 1000).toFixed(1)}s` : ""}
            {totalTokens ? ` · ${totalTokens.toLocaleString()} tokens` : ""}
          </span>
        ) : (
          <span>Type as the caller. Each reply comes from the real agent engine.</span>
        )}
        <div className="ml-auto">
          <TranscriptActions turns={t.turns} nodes={nodes} agentName={agent?.name} onReset={start} disabled={!started} />
        </div>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-stone-50/60 p-3">
        {!started ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <MessageSquare className="h-8 w-8 stroke-1 text-stone-300" />
            <p className="mt-2 text-sm font-medium">Chat with your agent</p>
            <p className="mt-1 max-w-xs text-xs text-stone-500">See which step it&apos;s on, which tools it calls and how fast it replies — using your current canvas, even before you save.</p>
            <Button size="sm" className="mt-4 bg-primary text-white hover:bg-primary/85" onClick={start}>
              Start chat test
            </Button>
          </div>
        ) : (
          t.turns.map((x) => <TurnView key={x.id} turn={x} nodes={nodes} agentName={agent?.name} />)
        )}
        {ended && (
          <div className="text-center">
            <Button size="sm" variant="outline" onClick={start}>
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Call ended — test again
            </Button>
          </div>
        )}
      </div>
      {started && (
        <form
          className="flex items-end gap-2 border-t border-stone-200 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <Textarea
            ref={inputRef}
            rows={1}
            value={input}
            disabled={ended}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder={ended ? "The call has ended" : "Say something as the caller…  (Enter to send)"}
            className="max-h-32 min-h-9 resize-none text-sm"
          />
          <Button type="submit" size="icon" disabled={busy || !input.trim() || ended} className="h-9 w-9 shrink-0 bg-primary text-white hover:bg-primary/85" aria-label="Send">
            {busy ? <Spinner className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      )}
    </div>
  );
}

type VoiceStatus = "idle" | "connecting" | "live" | "ended";

function VoiceTab({ agentId, agent, nodes, edges, startNodeId, variables, onNodeActivity }: LiveTabProps) {
  const t = useTranscript({ agentId, nodes, edges, onNodeActivity });
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [caption, setCaption] = useState("");
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const call = useRef<BrowserVoiceCall | null>(null);
  // Set when the agent's reply ends the call: hang up once that reply has been heard.
  const endAfterSpeech = useRef<{ message: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const scroller = useAutoScroll([t.turns, caption]);

  useEffect(() => {
    if (status !== "live") return;
    const i = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(i);
  }, [status]);
  useEffect(() => () => call.current?.stop(), []);

  const hangUp = useCallback(() => {
    if (endAfterSpeech.current) clearTimeout(endAfterSpeech.current.timer);
    endAfterSpeech.current = null;
    call.current?.stop();
    call.current = null;
    setStatus((s) => (s === "idle" ? s : "ended"));
    setSpeaking(false);
    setCaption("");
    setLevel(0);
  }, []);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("This browser can't use the microphone here", { description: "Voice tests need a secure (https) page and microphone access." });
      return;
    }
    t.reset();
    setSeconds(0);
    setCaption("");
    setMuted(false);
    setStatus("connecting");
    try {
      const s = await apiCreateTestSession(agentId, { nodes, edges, variables: variables(), start_node_id: startNodeId });
      const startId = startNodeId || nodes.find((n) => n.type === "start")?.id || null;
      const c = new BrowserVoiceCall((e) => {
        switch (e.type) {
          case "caption":
            setCaption(e.final ? "" : e.text);
            break;
          case "turn": {
            const r = e.result as { reply_text?: string; action?: string; node_id?: string | null; events?: TestEvent[]; latency_ms?: number; usage?: { total_tokens?: number }; ended?: boolean; error?: string };
            const previous = t.lastNode();
            const id = uid();
            t.update((ts) => [
              ...ts,
              { id: uid(), role: "user", content: e.heard },
              { id, role: "assistant", content: r.reply_text || "", events: r.events, latencyMs: r.latency_ms, tokens: tokensOf(r.events, r.usage), ended: r.ended, tracking: true, nodeId: previous },
            ]);
            void t.track(id, previous);
            if (r.error) toast.error("The model didn't answer that turn", { description: r.error });
            if ((r.ended || r.action === "transfer" || r.action === "hangup") && !endAfterSpeech.current) {
              const message = r.action === "transfer" ? "The agent transferred the call to a person (simulated), so the test call ended." : "The agent ended the call.";
              // Fallback in case playback events never arrive.
              const timer = setTimeout(() => {
                toast.info(message);
                hangUp();
              }, 20000);
              endAfterSpeech.current = { message, timer };
            }
            break;
          }
          case "timing":
          case "filler":
            t.update((ts) => {
              const last = [...ts].reverse().find((x) => x.role === "assistant" && !x.greeting);
              const patch = e.type === "timing" ? { timing: { waitMs: e.waitMs, replyMs: e.replyMs, firstAudioMs: e.firstAudioMs } } : { filler: true };
              return ts.map((x) => (x === last ? { ...x, ...patch } : x));
            });
            break;
          case "turn-dropped":
            t.update((ts) => {
              const last = [...ts].reverse().find((x) => x.role === "assistant" && !x.greeting);
              return ts.map((x) => (x === last ? { ...x, interrupted: true, tracking: false } : x));
            });
            break;
          case "speaking":
            setSpeaking(e.speaking);
            if (!e.speaking && endAfterSpeech.current) {
              toast.info(endAfterSpeech.current.message);
              hangUp();
            }
            break;
          case "level":
            setLevel(e.level);
            break;
          case "error":
            toast.error(e.message);
            hangUp();
            break;
          case "closed":
            hangUp();
            break;
        }
      });
      call.current = c;
      await c.start(s.ws_url);
      setStatus("live");
      // The gateway speaks the greeting itself; show it in the transcript too.
      if (agent?.greeting) {
        t.update((ts) => [{ id: uid(), role: "assistant", content: agent.greeting || "", greeting: true, nodeId: startId }, ...ts]);
      }
      t.markNode(startId);
    } catch (e) {
      call.current?.stop();
      call.current = null;
      setStatus("idle");
      const denied = (e as DOMException)?.name === "NotAllowedError";
      toast.error(denied ? "Microphone access was blocked" : "Couldn't start the voice test", {
        description: denied ? "Allow the microphone for this site in your browser's address bar, then try again." : errText(e),
      });
    }
  };

  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-stone-200 px-3 py-1.5 text-[11px] text-stone-500">
        <span className={cn("h-2 w-2 rounded-full", status === "live" ? "animate-pulse bg-emerald-500" : status === "connecting" ? "bg-amber-500" : "bg-stone-300")} />
        <span>{status === "live" ? `Live · ${mmss}` : status === "connecting" ? "Connecting…" : status === "ended" ? `Ended · ${mmss}` : "Real phone pipeline: speech-to-text, the agent's voice, barge-in"}</span>
        <div className="ml-auto">
          <TranscriptActions turns={t.turns} nodes={nodes} agentName={agent?.name} onReset={() => (hangUp(), t.reset(), setStatus("idle"))} disabled={status === "idle"} />
        </div>
      </div>
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-stone-50/60 p-3">
        {status === "idle" && !t.turns.length ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Phone className="h-8 w-8 stroke-1 text-stone-300" />
            <p className="mt-2 text-sm font-medium">Talk to your agent</p>
            <p className="mt-1 max-w-xs text-xs text-stone-500">
              Uses your microphone and the same speech recognition and voice ({agent?.voice || "default"}, {agent?.language || "en-IN"}) as a real phone call. Use headphones to avoid echo.
            </p>
          </div>
        ) : (
          t.turns.map((x) => <TurnView key={x.id} turn={x} nodes={nodes} agentName={agent?.name} />)
        )}
        {caption && (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-dashed border-stone-300 px-3.5 py-2 text-sm italic text-stone-500">{caption}…</div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-center gap-3 border-t border-stone-200 p-3">
        {status === "live" || status === "connecting" ? (
          <>
            <div className="flex w-24 items-center gap-1.5 text-[11px] text-stone-500">
              {speaking ? (
                <span className="text-stone-700">Agent speaking</span>
              ) : (
                <>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                    <div className="h-full bg-emerald-500 transition-[width] duration-75" style={{ width: `${muted ? 0 : Math.round(level * 100)}%` }} />
                  </div>
                  <span>{muted ? "muted" : "you"}</span>
                </>
              )}
            </div>
            <Button
              size="icon"
              variant="outline"
              className={cn("h-10 w-10 rounded-full", muted && "border-amber-500 text-amber-600")}
              disabled={status !== "live"}
              onClick={() => {
                call.current?.setMuted(!muted);
                setMuted(!muted);
              }}
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button size="icon" className="h-10 w-10 rounded-full bg-rose-600 text-white hover:bg-rose-500" onClick={hangUp} aria-label="End call">
              {status === "connecting" ? <Spinner className="h-4 w-4 animate-spin" /> : <PhoneOff className="h-4 w-4" />}
            </Button>
            <div className="w-24" />
          </>
        ) : (
          <Button className="rounded-full bg-emerald-600 px-5 text-white hover:bg-emerald-500" onClick={start}>
            <Phone className="mr-2 h-4 w-4" /> {status === "ended" ? "Call again" : "Start voice test"}
          </Button>
        )}
      </div>
    </div>
  );
}
