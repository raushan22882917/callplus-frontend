"use client";

import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SentimentBadge, humanizeOutcome } from "@/components/calls/call-insight";
import { apiGetCall, apiGetCallTranscript, apiGetAIAgent, apiAnalyzeCall } from "@/lib/api/endpoints";
import { formatDate, formatDuration } from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Bot, User, Volume2, RefreshCw, Terminal, Sparkles } from "lucide-react";
import Link from "next/link";

export default function CallDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const callId = params.id as string;
  const queryClient = useQueryClient();
  const analyzeMutation = useMutation({
    mutationFn: () => apiAnalyzeCall(callId),
    onSuccess: (updated) => queryClient.setQueryData(["call", callId], updated),
  });

  const callQuery = useQuery({
    queryKey: ["call", callId],
    queryFn: () => apiGetCall(callId),
    enabled: !!callId,
  });

  const transcriptQuery = useQuery({
    queryKey: ["call-transcript", callId],
    queryFn: () => apiGetCallTranscript(callId),
    enabled: !!callId,
    refetchInterval: (query) => {
      // If call is ringing or in_progress, poll transcript every 3s
      const status = callQuery.data?.status;
      return status === "in_progress" || status === "ringing" ? 3000 : false;
    },
  });

  const agentQuery = useQuery({
    queryKey: ["ai-agent", callQuery.data?.ai_agent_id],
    queryFn: () => apiGetAIAgent(callQuery.data!.ai_agent_id!),
    enabled: !!callQuery.data?.ai_agent_id,
  });

  const call = callQuery.data;
  const transcript = transcriptQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Back button & top bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 text-stone-500 hover:text-stone-900 "
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-stone-900 font-mono">
                Call #{callId.slice(0, 8)}
              </h1>
              {call && <StatusBadge status={call.status} />}
              {call?.answered_by && call.answered_by !== "human" && call.answered_by !== "unknown" && (
                <Badge variant="warning" title={`Twilio reported: ${call.answered_by}`}>
                  {call.answered_by === "fax" ? "Fax" : "Answering machine"}
                </Badge>
              )}
            </div>
            <p className="text-xs font-mono text-stone-500">
              Session Telemetry & Turn-by-Turn Audio Dialogue
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              callQuery.refetch();
              transcriptQuery.refetch();
            }}
            className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh Telemetry
          </Button>
        </div>
      </div>

      {callQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full bg-stone-200" />
          <Skeleton className="h-80 w-full bg-stone-200" />
        </div>
      ) : !call ? (
        <Card className="border-stone-200 bg-card p-8 text-center text-stone-500">
          Call session not found or access denied.
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left / Top Details Column */}
          <div className="space-y-6 lg:col-span-1">
            {/* AI Insight */}
            <Card className="border-stone-200 bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-700" />
                    AI Summary
                  </CardTitle>
                  <SentimentBadge sentiment={call.sentiment} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                {call.summary ? (
                  <>
                    <p className="leading-relaxed text-stone-800">{call.summary}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500">
                      {call.intent && <span>Intent: <b className="text-stone-700">{call.intent}</b></span>}
                      {call.outcome && (
                        <span>Outcome: <b className="capitalize text-stone-700">{humanizeOutcome(call.outcome)}</b></span>
                      )}
                    </div>
                    {call.action_items && call.action_items.length > 0 && (
                      <div>
                        <p className="mb-1 text-[11px] font-semibold text-stone-500">Follow-ups</p>
                        <ul className="list-disc space-y-0.5 pl-4 text-stone-700">
                          {call.action_items.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-stone-500">
                    {call.status === "completed"
                      ? "No summary yet. It is generated automatically after the call ends."
                      : "A summary is generated once the call ends."}
                  </p>
                )}
                {call.status === "completed" && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={analyzeMutation.isPending}
                    onClick={() => analyzeMutation.mutate()}
                    className="w-full border-stone-200 text-xs text-stone-700"
                  >
                    <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${analyzeMutation.isPending ? "animate-spin" : ""}`} />
                    {call.summary ? "Re-run analysis" : "Generate summary"}
                  </Button>
                )}
                {analyzeMutation.isError && (
                  <p className="text-red-600">The analysis failed. Try again shortly.</p>
                )}
              </CardContent>
            </Card>

            {/* Metadata Card */}
            <Card className="border-stone-200 bg-card">
              <CardHeader className="pb-3 border-b border-stone-200">
                <CardTitle className="text-sm font-semibold text-stone-900">
                  Call Parameters
                </CardTitle>
                <CardDescription className="text-xs text-stone-500">
                  Telephony routing and timing metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs font-mono pt-4">
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">DIRECTION</span>
                  <span className="text-stone-800 uppercase font-semibold">
                    {call.direction}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">TO NUMBER</span>
                  <span className="text-stone-900 font-semibold">{call.to_number}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">FROM NUMBER</span>
                  <span className="text-stone-900 font-semibold">{call.from_number}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">DURATION</span>
                  <span className="text-stone-900 font-semibold">
                    {formatDuration(call.duration_seconds || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">STARTED AT</span>
                  <span className="text-stone-700">
                    {call.started_at ? formatDate(call.started_at) : "Pending"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-stone-200">
                  <span className="text-stone-500">ENDED AT</span>
                  <span className="text-stone-700">
                    {call.ended_at ? formatDate(call.ended_at) : "In Progress"}
                  </span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-stone-500">CREATED</span>
                  <span className="text-stone-700">{formatDate(call.created_at)}</span>
                </div>
              </CardContent>
            </Card>

            {/* AI Agent Card */}
            {call.ai_agent_id && (
              <Card className="border-stone-200 bg-card">
                <CardHeader className="pb-3 border-b border-stone-200">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                      <Bot className="h-4 w-4 text-emerald-700" />
                      Assigned AI Agent
                    </CardTitle>
                    <StatusBadge status={agentQuery.data?.status || "active"} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs pt-4">
                  <p className="font-semibold text-stone-900">
                    {agentQuery.data?.name || call.ai_agent_id}
                  </p>
                  <p className="text-stone-600 text-[11px] line-clamp-2">
                    {agentQuery.data?.description || "Autonomous Voice Agent"}
                  </p>
                  <div className="flex items-center gap-3 pt-2 font-mono text-[11px] text-stone-500">
                    <span>Lang: {agentQuery.data?.language || "en"}</span>
                    <span>•</span>
                    <span>Voice: {agentQuery.data?.voice || "default"}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Audio Recording Player */}
            {call.recording_url && (
              <Card className="border-stone-200 bg-card">
                <CardHeader className="pb-3 border-b border-stone-200">
                  <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-emerald-700" />
                    Call Recording
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-4">
                  <audio controls className="w-full h-9 rounded bg-stone-100 border border-stone-200">
                    <source src={call.recording_url} type="audio/mpeg" />
                    <source src={call.recording_url} type="audio/wav" />
                    Your browser does not support the audio element.
                  </audio>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full border-stone-200 text-xs text-stone-700"
                  >
                    <a href={call.recording_url} target="_blank" rel="noreferrer">
                      Download Audio File
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Turn-by-Turn Transcript */}
          <div className="lg:col-span-2">
            <Card className="border-stone-200 bg-card h-full flex flex-col">
              <CardHeader className="border-b border-stone-200 pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-emerald-700" />
                      Turn-by-Turn Transcript
                    </CardTitle>
                    <CardDescription className="text-xs text-stone-500">
                      Real-time conversational turns between caller and AI engine
                    </CardDescription>
                  </div>
                  <span className="text-xs font-mono text-stone-500">
                    {transcript.length} turns recorded
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-4 flex-1 overflow-y-auto space-y-4 max-h-[650px]">
                {transcriptQuery.isLoading ? (
                  <div className="space-y-3 py-6">
                    <Skeleton className="h-14 w-3/4 bg-stone-200 rounded-lg" />
                    <Skeleton className="h-14 w-2/3 ml-auto bg-stone-200 rounded-lg" />
                    <Skeleton className="h-14 w-3/4 bg-stone-200 rounded-lg" />
                  </div>
                ) : transcript.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center text-stone-500">
                    <Bot className="h-10 w-10 stroke-1 text-stone-400 mb-3" />
                    <p className="text-sm font-medium text-stone-700">
                      No transcript turns yet
                    </p>
                    <p className="text-xs text-stone-500 max-w-sm mt-1">
                      Audio is either currently streaming or transcript generation is pending.
                    </p>
                  </div>
                ) : (
                  transcript.map((msg, idx) => {
                    const isAssistant = msg.role === "assistant";
                    const isSystem = msg.role === "system";

                    if (isSystem) {
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-center gap-2 py-1 text-[11px] font-mono text-stone-500"
                        >
                          <Terminal className="h-3 w-3" />
                          <span>{msg.content}</span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-3 ${
                          isAssistant ? "justify-start" : "justify-end"
                        }`}
                      >
                        {isAssistant && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 mt-0.5">
                            <Bot className="h-4 w-4" />
                          </div>
                        )}

                        <div
                          className={`max-w-[80%] rounded-lg px-3.5 py-2.5 text-xs ${
                            isAssistant
                              ? "bg-stone-100 text-stone-900 border border-stone-200"
                              : "bg-primary text-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 mb-1 text-[10px] font-mono opacity-80">
                            <span className="font-semibold ">
                              {isAssistant ? "AI Agent" : "Caller"}
                            </span>
                            {msg.timestamp && (
                              <span>{formatDate(msg.timestamp)}</span>
                            )}
                          </div>
                          <p className="leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>

                        {!isAssistant && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-stone-200 text-stone-600 border border-stone-300 mt-0.5">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
