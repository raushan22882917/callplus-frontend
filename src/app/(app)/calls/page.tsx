"use client";

import { languageLabel } from "@/lib/sarvam";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { SentimentBadge, humanizeOutcome } from "@/components/calls/call-insight";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetCalls,
  apiCreateCall,
  apiGetAIAgents,
  apiGetPhoneNumbers,
  apiGetCallTranscript,
  apiGetScheduledCallbacks,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Call } from "@/lib/types/api";
import { formatDate, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
import { StatStrip } from "@/components/app/stat-strip";
import { EmptyState } from "@/components/app/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PhoneCall, PhoneForwarded, Search, Delete } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";

const filterSelect = "h-8 rounded-md border border-input bg-card px-2.5 text-[13px] text-stone-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15";

export default function CallsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [searchTerm, setSearchTerm] = useState("");
  const [directionFilter, setDirectionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isNewCallOpen, setIsNewCallOpen] = useState(false);
  const [isFlowPickerOpen, setIsFlowPickerOpen] = useState(false);
  const [analyzingCallId, setAnalyzingCallId] = useState<string | null>(null);

  // Form states for outbound call
  const [quickDial, setQuickDial] = useState("");
  const [toNumber, setToNumber] = useState("");
  const [fromNumber, setFromNumber] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const callsQuery = useQuery({
    queryKey: ["calls", currentTenant?.id],
    queryFn: () => apiGetCalls(100, 0),
    enabled: !!currentTenant?.id,
  });

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id,
  });

  const phoneNumbersQuery = useQuery({
    queryKey: ["phone-numbers", currentTenant?.id],
    queryFn: apiGetPhoneNumbers,
    enabled: !!currentTenant?.id,
  });

  const callbacksQuery = useQuery({
    queryKey: ["scheduled-callbacks", currentTenant?.id],
    queryFn: apiGetScheduledCallbacks,
    enabled: !!currentTenant?.id,
    refetchInterval: 30_000,
  });

  const createCallMutation = useMutation({
    mutationFn: apiCreateCall,
    onSuccess: (newCall) => {
      toast.success("Outbound call queued successfully", {
        description: `Call ID: ${newCall.id}`,
      });
      queryClient.invalidateQueries({ queryKey: ["calls"] });
      setIsNewCallOpen(false);
      setToNumber("");
    },
    onError: (err: ApiErrorLike) => {
      const message = getApiErrorMessage(err, "Please check phone number format and credentials.");
      toast.error("The call could not start", {
        description: message,
        // The usual cause is a carrier that is not set up: take them straight to the fix.
        action: /Twilio|Exotel/i.test(message) ? { label: "Fix this", onClick: () => router.push("/integrations") } : undefined,
      });
    },
  });

  const openDialer = (prefill?: string) => {
    if (phoneNumbersQuery.data?.length && !fromNumber) {
      // Prefer an Indian carrier (Exotel) number: it does not depend on a Twilio account.
      const preferred = phoneNumbersQuery.data.find((pn) => pn.provider === "exotel") ?? phoneNumbersQuery.data[0];
      setFromNumber(preferred.e164_number);
    }
    if (agentsQuery.data?.length && !selectedAgentId) setSelectedAgentId(agentsQuery.data[0].id);
    if (prefill !== undefined) setToNumber(prefill);
    setIsNewCallOpen(true);
  };

  const handleInitiateCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toNumber || !selectedAgentId || !fromNumber) {
      toast.error("Please fill in all required fields.");
      return;
    }

    createCallMutation.mutate({
      direction: "outbound",
      to_number: toNumber,
      from_number: fromNumber,
      ai_agent_id: selectedAgentId,
    });
  };

  const handleAnalyzeCall = async (call: Call) => {
    try {
      setAnalyzingCallId(call.id);
      let transcriptDialogue = "";
      try {
        const transcript = await apiGetCallTranscript(call.id);
        if (transcript && transcript.length > 0) {
          transcriptDialogue = transcript
            .map((turn) => `${turn.role.toUpperCase()}: ${turn.content}`)
            .join("\n");
        }
      } catch (err) {
        // Transcript might not exist yet if call is in progress or processing
      }

      const durationText = formatDuration(call.duration_seconds || 0);
      let prompt = `Here is the telemetry and dialogue for Call session #${call.id.slice(0, 8)}:
- Direction: ${call.direction.toUpperCase()}
- Destination: ${call.to_number}
- Caller ID: ${call.from_number}
- Status: ${call.status}
- Duration: ${durationText}
${call.recording_url ? `- Recording URL: ${call.recording_url}` : ""}`;

      if (transcriptDialogue) {
        prompt += `\n\nFull Call Conversation Transcript:\n"""\n${transcriptDialogue}\n"""\n\nPlease provide:
1. Executive summary of the conversation
2. Customer sentiment analysis (Positive, Neutral, or Frustrated)
3. Key issues identified or resolved
4. Recommended follow-up actions`;
      } else {
        prompt += `\n\n(Note: No raw speech-to-text transcript was captured for this call session yet).
Please analyze this call session based on the telemetry above, and suggest standard customer follow-up actions and diagnostics for a ${call.status} ${call.direction} call.`;
      }

      openAssistantDrawer(prompt);
    } catch (err) {
      toast.error("Could not prepare AI analysis for this call");
    } finally {
      setAnalyzingCallId(null);
    }
  };

  const calls = callsQuery.data || [];

  const filteredCalls = calls.filter((c) => {
    const matchesSearch =
      c.to_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.from_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.summary ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.intent ?? "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDirection =
      directionFilter === "all" || c.direction === directionFilter;

    const matchesStatus =
      statusFilter === "all" || c.status === statusFilter;

    return matchesSearch && matchesDirection && matchesStatus;
  });

  const totalCalls = calls.length;
  const inboundCalls = calls.filter((c) => c.direction === "inbound").length;
  const outboundCalls = calls.filter((c) => c.direction === "outbound").length;
  const completedCalls = calls.filter((c) => c.status === "completed").length;

  return (
    <div>
      <PageHeader
        title="Calls"
        count={totalCalls}
        description="Every inbound and outbound call, with the AI's summary and recording."
        askAi="Summarise recent call activity: completed versus failed, and anything unusual across inbound and outbound."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => callsQuery.refetch()} disabled={callsQuery.isFetching}>
              {callsQuery.isFetching ? "Refreshing" : "Refresh"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const agents = agentsQuery.data || [];
                if (agents.length === 1) {
                  router.push(`/calls/flow/${agents[0].id}`);
                } else {
                  setIsFlowPickerOpen(true);
                }
              }}
            >
              Flow studio
            </Button>
            {hasPermission("calls.manage") && (
              <Button size="sm" onClick={() => openDialer()}>
                <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
                Place a call
              </Button>
            )}
          </>
        }
      />

      {hasPermission("calls.manage") && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            openDialer(quickDial.trim());
            setQuickDial("");
          }}
          className="mb-4 flex items-center gap-3 rounded-xl border border-stone-200 bg-card px-3 py-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <PhoneCall className="h-4 w-4" />
          </span>
          <input
            aria-label="Quick dial"
            inputMode="tel"
            autoComplete="off"
            placeholder="Type a number to call, e.g. +91 98765 43210"
            value={quickDial}
            onChange={(e) => setQuickDial(e.target.value.replace(/[^\d+*#\s-]/g, ""))}
            className="min-w-0 flex-1 bg-transparent font-mono text-sm text-stone-900 outline-none placeholder:font-sans placeholder:text-stone-400"
          />
          <button
            type="button"
            onClick={() => openDialer(quickDial.trim())}
            className="hidden rounded-lg px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 sm:block"
          >
            Open keypad
          </button>
          <button
            type="submit"
            disabled={!quickDial.trim()}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-40"
          >
            Call
          </button>
        </form>
      )}

      {(callbacksQuery.data?.length ?? 0) > 0 && (
        <section className="mb-4 rounded-xl border border-border bg-card p-4" aria-label="Callbacks scheduled">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-stone-900">
            <PhoneForwarded className="h-4 w-4 text-emerald-600" /> The AI will call these people back
          </h2>
          <ul className="mt-3 divide-y divide-stone-100">
            {callbacksQuery.data!.map((cb) => (
              <li key={cb.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-[13px]">
                <span className="font-medium text-stone-900">{cb.customer_name || "Customer"}</span>
                <span className="min-w-0 flex-1 truncate text-stone-500">{cb.payload.reason || "Asked to be called back"}</span>
                <span className="tabular-nums text-stone-700">{formatDate(cb.due_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <StatStrip
        items={[
          { label: "Calls", value: totalCalls },
          { label: "Inbound", value: inboundCalls },
          { label: "Outbound", value: outboundCalls },
          { label: "Completed", value: totalCalls > 0 ? `${Math.round((completedCalls / totalCalls) * 100)}%` : "0%" },
        ]}
      />

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-stone-400" />
          <Input placeholder="Search by number or call ID" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
        </div>
        <select value={directionFilter} onChange={(e) => setDirectionFilter(e.target.value)} className={filterSelect} aria-label="Direction">
          <option value="all">All directions</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={filterSelect} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In progress</option>
          <option value="ringing">Ringing</option>
          <option value="queued">Queued</option>
          <option value="no_answer">No answer</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {callsQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : filteredCalls.length === 0 ? (
        <EmptyState art="calls" title="No calls match" description="Nothing fits this search or filter yet. Clear them, or place a call to see it appear here." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Length</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>When</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCalls.map((call) => (
                <TableRow key={call.id}>
                  <TableCell>
                    <Link href={`/calls/${call.id}`} className="block hover:underline underline-offset-2">
                      <span className="block text-[13.5px] font-medium tabular-nums">{call.direction === "inbound" ? call.from_number : call.to_number}</span>
                      <span className="mt-0.5 block text-[12px] capitalize text-stone-400">
                        {call.direction}
                        {call.mission?.callback_of ? <span className="ml-1.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-medium normal-case text-emerald-700">Callback{call.mission.attempt && call.mission.attempt > 1 ? ` · try ${call.mission.attempt}` : ""}</span> : null}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusDot status={call.status} />
                  </TableCell>
                  <TableCell className="tabular-nums text-stone-600">{formatDuration(call.duration_seconds || 0)}</TableCell>
                  <TableCell className="max-w-sm">
                    {call.summary ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <SentimentBadge sentiment={call.sentiment} />
                          {call.outcome && <span className="text-[12px] text-stone-500">{humanizeOutcome(call.outcome)}</span>}
                        </div>
                        <p className="line-clamp-2 text-[12.5px] text-stone-600">{call.summary}</p>
                      </div>
                    ) : (
                      <span className="text-stone-300">–</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-stone-600">{formatDate(call.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {call.recording_url && (
                        <Button variant="ghost" size="sm" asChild className="text-stone-500">
                          <a href={call.recording_url} target="_blank" rel="noreferrer">
                            Listen
                          </a>
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" disabled={analyzingCallId === call.id} onClick={() => handleAnalyzeCall(call)} className="text-stone-500" title="Ask AI to analyse this call and its transcript">
                        {analyzingCallId === call.id ? "Analysing" : "Ask AI"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Outbound Call Modal: a phone dialer */}
      <Dialog open={isNewCallOpen} onOpenChange={setIsNewCallOpen}>
        <DialogContent className="sm:max-w-[340px]">
          <form onSubmit={handleInitiateCall}>
            <DialogHeader>
              <DialogTitle className="text-center">Place a call</DialogTitle>
              <DialogDescription className="text-center text-xs text-stone-500">
                Type or tap a number. Your AI agent will do the talking.
              </DialogDescription>
            </DialogHeader>

            <div className="py-3">
              <div className="flex items-center gap-1 rounded-2xl bg-stone-100/70 px-3 py-2">
                <input
                  id="to-number"
                  aria-label="Phone number"
                  inputMode="tel"
                  autoComplete="off"
                  placeholder="+91 98765 43210"
                  value={toNumber}
                  onChange={(e) => setToNumber(e.target.value.replace(/[^\d+*#\s-]/g, ""))}
                  className="min-w-0 flex-1 bg-transparent text-center font-mono text-xl tracking-wide text-stone-900 outline-none placeholder:text-stone-300"
                />
                <button
                  type="button"
                  aria-label="Delete last digit"
                  onClick={() => setToNumber((v) => v.slice(0, -1))}
                  disabled={!toNumber}
                  className="rounded-full p-1.5 text-stone-400 hover:text-stone-700 disabled:opacity-30"
                >
                  <Delete className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "+", "0", "#"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setToNumber((v) => v + k)}
                    className="h-12 rounded-full bg-card text-lg font-medium text-stone-800 shadow-sm ring-1 ring-stone-200 transition hover:bg-stone-50 active:scale-95"
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                <label className="block text-[11px] font-medium uppercase tracking-wide text-stone-500" htmlFor="from-number">
                  Call from
                </label>
                {phoneNumbersQuery.data?.length && !phoneNumbersQuery.data.some((pn) => pn.provider === "exotel") ? (
                  <p className="text-[11px] leading-snug text-stone-500">
                    Calling from a Twilio number needs an active Twilio account. To call from an Indian number, connect Exotel and add your number under{" "}
                    <Link href="/phone-numbers" className="underline">Phone numbers</Link>.
                  </p>
                ) : null}
                {phoneNumbersQuery.data?.length ? (
                  <select
                    id="from-number"
                    value={fromNumber}
                    onChange={(e) => setFromNumber(e.target.value)}
                    className="h-9 w-full rounded-full border border-stone-200 bg-card px-3 font-mono text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                    required
                  >
                    {phoneNumbersQuery.data.map((pn) => (
                      <option key={pn.id} value={pn.e164_number}>
                        {pn.e164_number}
                        {pn.provider === "exotel" ? " · Exotel" : pn.provider === "twilio" ? " · Twilio" : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id="from-number"
                    placeholder="Your business number"
                    value={fromNumber}
                    onChange={(e) => setFromNumber(e.target.value)}
                    className="rounded-full font-mono text-xs"
                    required
                  />
                )}

                <label className="block pt-1 text-[11px] font-medium uppercase tracking-wide text-stone-500" htmlFor="ai-agent">
                  AI agent
                </label>
                {agentsQuery.data?.length ? (
                  <select
                    id="ai-agent"
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="h-9 w-full rounded-full border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                    required
                  >
                    {agentsQuery.data.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({languageLabel(ag.language)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-amber-600">Create an AI agent first, under AI agents.</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <Button type="button" variant="ghost" onClick={() => setIsNewCallOpen(false)} className="text-xs text-stone-500">
                Cancel
              </Button>
              <button
                type="submit"
                aria-label="Place call"
                disabled={createCallMutation.isPending || !toNumber}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md transition hover:bg-emerald-700 active:scale-95 disabled:opacity-40"
              >
                {createCallMutation.isPending ? <Spinner className="h-5 w-5 animate-spin" /> : <PhoneCall className="h-5 w-5" />}
              </button>
              <span className="w-[60px]" />
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Flow Studio agent picker */}
      <Dialog open={isFlowPickerOpen} onOpenChange={setIsFlowPickerOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Open Flow Studio</DialogTitle>
            <DialogDescription className="text-xs">
              Choose which AI agent&apos;s conversation flow to edit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-2">
            {(agentsQuery.data || []).length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                No AI agents yet — create one first.
              </p>
            ) : (
              (agentsQuery.data || []).map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => {
                    setIsFlowPickerOpen(false);
                    router.push(`/calls/flow/${agent.id}`);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-stone-800 hover:bg-stone-100 border border-transparent hover:border-stone-200 transition-colors"
                >
                  {agent.name}
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
