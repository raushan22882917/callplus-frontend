"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, PhoneCall, PhoneMissed, Play, RefreshCw, Undo2, Voicemail as VoicemailIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CallDialog } from "@/components/channels/call-dialog";
import {
  apiCallbackMissedCall,
  apiGetMissedCalls,
  apiGetVoicemailRecording,
  apiGetVoicemails,
  apiSetMissedCallHandled,
  apiSetVoicemailHandled,
  type MissedCall,
  type Voicemail,
} from "@/lib/api/channels";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate, formatDuration } from "@/lib/utils";
import { PageTitle } from "@/components/app/page-header"

const REASON_LABEL: Record<MissedCall["reason"], string> = {
  "no-answer": "No answer",
  busy: "Busy",
  failed: "Failed",
  voicemail: "Voicemail left",
};

function VoicemailPlayer({ voicemail }: { voicemail: Voicemail }) {
  const [url, setUrl] = useState<string | null>(null);
  const load = useMutation({
    mutationFn: () => apiGetVoicemailRecording(voicemail.id),
    onSuccess: (blob) => setUrl(URL.createObjectURL(blob)),
    onError: (err) => toast.error("Could not load the recording", { description: getApiErrorMessage(err) }),
  });
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  if (!voicemail.recording_url) return <p className="text-xs text-stone-500">Recording not available yet.</p>;
  if (url) return <audio controls autoPlay src={url} className="h-9 w-full" aria-label="Voicemail recording" />;
  return (
    <Button size="sm" variant="outline" className="text-xs" disabled={load.isPending} onClick={() => load.mutate()}>
      <Play className="mr-1.5 h-3.5 w-3.5" />
      {load.isPending ? "Loading..." : "Play recording"}
    </Button>
  );
}

function QueryState({
  isLoading,
  isError,
  error,
  empty,
  emptyText,
  onRetry,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  empty: boolean;
  emptyText: string;
  onRetry: () => void;
}) {
  if (isLoading)
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  if (isError)
    return (
      <Card className="space-y-3 p-8 text-center text-sm text-stone-500">
        <p>{getApiErrorMessage(error, "Could not load this list.")}</p>
        <div>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      </Card>
    );
  if (empty)
    return <Card className="p-10 text-center text-sm text-stone-500">{emptyText}</Card>;
  return null;
}

export default function MissedCallsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const [showHandled, setShowHandled] = useState(false);
  const [callbackTarget, setCallbackTarget] = useState<{ id: string; number: string } | null>(null);
  const canManage = hasPermission("calls.manage");

  const missedQuery = useQuery({
    queryKey: ["missed-calls", currentTenant?.id, showHandled],
    queryFn: () => apiGetMissedCalls(showHandled ? undefined : false),
    enabled: !!currentTenant?.id,
    refetchInterval: 30_000,
  });
  const voicemailQuery = useQuery({
    queryKey: ["voicemails", currentTenant?.id, showHandled],
    queryFn: () => apiGetVoicemails(showHandled ? undefined : false),
    enabled: !!currentTenant?.id,
    refetchInterval: 30_000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["missed-calls"] });
    queryClient.invalidateQueries({ queryKey: ["voicemails"] });
  };

  const missedHandled = useMutation({
    mutationFn: ({ id, handled }: { id: string; handled: boolean }) => apiSetMissedCallHandled(id, handled),
    onSuccess: refresh,
    onError: (err) => toast.error("Could not update", { description: getApiErrorMessage(err) }),
  });
  const voicemailHandled = useMutation({
    mutationFn: ({ id, handled }: { id: string; handled: boolean }) => apiSetVoicemailHandled(id, handled),
    onSuccess: refresh,
    onError: (err) => toast.error("Could not update", { description: getApiErrorMessage(err) }),
  });
  const callback = useMutation({
    mutationFn: ({ id, ...options }: { id: string } & Parameters<typeof apiCallbackMissedCall>[1]) =>
      apiCallbackMissedCall(id, options),
    onSuccess: (res) => {
      toast.success(res.mode === "ai" ? "AI callback started" : "Calling your phone first");
      setCallbackTarget(null);
      refresh();
      queryClient.invalidateQueries({ queryKey: ["calls"] });
    },
    onError: (err) => toast.error("Callback failed", { description: getApiErrorMessage(err) }),
  });

  const missed = missedQuery.data ?? [];
  const voicemails = voicemailQuery.data ?? [];

  const who = (name: string | null, number: string | null) => name && name !== number ? `${name} (${number ?? "unknown"})` : (number ?? "Unknown caller");

  const renderCallback = (missedCallId: string | null, number: string | null) =>
    canManage && missedCallId && number?.startsWith("+") ? (
      <Button size="sm" variant="outline" className="text-xs" onClick={() => setCallbackTarget({ id: missedCallId, number })}>
        <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
        Call back
      </Button>
    ) : null;

  const handledButton = (handled: boolean, pending: boolean, onClick: () => void) =>
    canManage ? (
      <Button size="sm" variant="ghost" className="text-xs" disabled={pending} onClick={onClick}>
        {handled ? <Undo2 className="mr-1.5 h-3.5 w-3.5" /> : <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />}
        {handled ? "Reopen" : "Mark handled"}
      </Button>
    ) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle back={{ href: "/channels", label: "Channels" }} title="Missed calls and voicemail" description={<>Inbound calls nobody answered, and messages callers left. Enable voicemail under Channels.</>} />
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-stone-600">
            <input
              type="checkbox"
              checked={showHandled}
              onChange={(e) => setShowHandled(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-stone-300"
            />
            Show handled
          </label>
          <Button variant="outline" size="sm" className="text-xs" onClick={refresh}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      <Tabs defaultValue="missed">
        <TabsList>
          <TabsTrigger value="missed">
            <PhoneMissed className="mr-1.5 h-3.5 w-3.5" />
            Missed calls {missed.length > 0 && `(${missed.length})`}
          </TabsTrigger>
          <TabsTrigger value="voicemail">
            <VoicemailIcon className="mr-1.5 h-3.5 w-3.5" />
            Voicemail {voicemails.length > 0 && `(${voicemails.length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="missed" className="mt-4 space-y-3">
          <QueryState
            isLoading={missedQuery.isLoading}
            isError={missedQuery.isError}
            error={missedQuery.error}
            empty={missed.length === 0}
            emptyText={showHandled ? "No missed calls recorded yet." : "No unhandled missed calls. Nice."}
            onRetry={() => missedQuery.refetch()}
          />
          {missed.map((m) => (
            <Card key={m.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-stone-900">
                    {who(m.customer_name, m.from_number)}
                  </p>
                  <Badge variant={m.reason === "voicemail" ? "purple" : "warning"}>{REASON_LABEL[m.reason]}</Badge>
                  {m.handled && <Badge variant="success">Handled</Badge>}
                </div>
                <p className="text-xs text-stone-500">
                  {formatDate(m.created_at)}
                  {m.to_number ? ` · to ${m.to_number}` : ""}
                  {m.callback_call_id ? " · callback placed" : ""}
                </p>
                {m.voicemail?.transcription && (
                  <p className="line-clamp-2 text-xs italic text-stone-600">
                    &ldquo;{m.voicemail.transcription}&rdquo;
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {renderCallback(m.id, m.from_number)}
                {handledButton(m.handled, missedHandled.isPending, () =>
                  missedHandled.mutate({ id: m.id, handled: !m.handled })
                )}
              </div>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="voicemail" className="mt-4 space-y-3">
          <QueryState
            isLoading={voicemailQuery.isLoading}
            isError={voicemailQuery.isError}
            error={voicemailQuery.error}
            empty={voicemails.length === 0}
            emptyText={showHandled ? "No voicemails yet." : "No unhandled voicemails."}
            onRetry={() => voicemailQuery.refetch()}
          />
          {voicemails.map((v: Voicemail) => (
            <Card key={v.id} className="space-y-3 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-stone-900">
                      {who(v.customer_name, v.from_number)}
                    </p>
                    {v.handled && <Badge variant="success">Handled</Badge>}
                  </div>
                  <p className="text-xs text-stone-500">
                    {formatDate(v.created_at)}
                    {v.duration_seconds != null ? ` · ${formatDuration(v.duration_seconds)}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {renderCallback(v.missed_call_id, v.from_number)}
                  {handledButton(v.handled, voicemailHandled.isPending, () =>
                    voicemailHandled.mutate({ id: v.id, handled: !v.handled })
                  )}
                </div>
              </div>
              <p className="rounded-md bg-stone-50 p-3 text-sm text-stone-700 ">
                {v.transcription ??
                  (v.transcription_status === "failed"
                    ? "Transcription failed. Listen to the recording."
                    : "Transcript is still being prepared.")}
              </p>
              <VoicemailPlayer voicemail={v} />
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {callbackTarget && (
        <CallDialog
          open
          onOpenChange={(open) => {
            if (!open) setCallbackTarget(null);
          }}
          title="Call back"
          toNumber={callbackTarget.number}
          submitting={callback.isPending}
          onSubmit={(opts) =>
            callback.mutate({
              id: callbackTarget.id,
              mode: opts.mode,
              ai_agent_id: opts.ai_agent_id,
              agent_phone: opts.agent_phone,
            })
          }
        />
      )}
    </div>
  );
}
