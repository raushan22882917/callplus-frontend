"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneMissed, RefreshCw, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ChannelIcon } from "@/components/channels/channel-meta";
import { ChannelSettingsDialog } from "@/components/channels/settings-dialog";
import {
  apiGetChannelSettings,
  apiUpdateChannelSettings,
  type ChannelSettings,
} from "@/lib/api/channels";
import { apiGetAIAgents } from "@/lib/api/endpoints";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { PageTitle } from "@/components/app/page-header"

export default function ChannelsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const [editing, setEditing] = useState<ChannelSettings | null>(null);
  const canManage = hasPermission("integrations.manage");

  const settingsQuery = useQuery({
    queryKey: ["channel-settings", currentTenant?.id],
    queryFn: apiGetChannelSettings,
    enabled: !!currentTenant?.id,
  });

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id,
  });
  const agents = (agentsQuery.data ?? []).filter((agent) => agent.status !== "disabled");

  const toggle = useMutation({
    mutationFn: ({ channel, enabled }: { channel: ChannelSettings["channel"]; enabled: boolean }) =>
      apiUpdateChannelSettings(channel, { enabled }),
    onSuccess: (s) => {
      toast.success(`${s.label} ${s.enabled ? "enabled" : "disabled"}`);
      queryClient.invalidateQueries({ queryKey: ["channel-settings"] });
    },
    onError: (err) => toast.error("Could not change the channel", { description: getApiErrorMessage(err) }),
  });

  const assignAgent = useMutation({
    mutationFn: ({ channel, agentId }: { channel: ChannelSettings["channel"]; agentId: string }) =>
      apiUpdateChannelSettings(channel, {
        ai_agent_id: agentId || undefined,
        clear_ai_agent: !agentId,
      }),
    onSuccess: (s) => {
      const name = agents.find((agent) => agent.id === s.ai_agent_id)?.name;
      toast.success(name ? `${s.label} will be answered by ${name}` : `${s.label} will wait for your team`);
      queryClient.invalidateQueries({ queryKey: ["channel-settings"] });
    },
    onError: (err) => toast.error("Could not assign the agent", { description: getApiErrorMessage(err) }),
  });

  // Voicemail recording was removed; an old voicemail row from the API is not shown.
  const channels = (settingsQuery.data ?? []).filter((c) => c.channel !== "voicemail" && c.channel !== "sms");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Channels" description={<>Connect email, website chat and web forms. WhatsApp and voice are configured on their own pages.</>} />
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="text-xs">
            <Link href="/channels/missed">
              <PhoneMissed className="mr-1.5 h-3.5 w-3.5" />
              Missed calls
            </Link>
          </Button>
          <Button asChild size="sm" className="text-xs">
            <Link href="/channels/widget">Design chat widget</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => settingsQuery.refetch()} className="text-xs">
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {settingsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : settingsQuery.isError ? (
        <Card className="space-y-3 p-8 text-center text-sm text-stone-500">
          <p>{getApiErrorMessage(settingsQuery.error, "Could not load channel settings.")}</p>
          <div>
            <Button size="sm" variant="outline" onClick={() => settingsQuery.refetch()}>
              Retry
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
        {agentsQuery.isError && (
          <p className="rounded-lg bg-amber-50 p-2 text-[12px] text-amber-900">
            AI agents could not be loaded, so they are not listed on these cards. {getApiErrorMessage(agentsQuery.error)}
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {channels.map((c) => {
            const assigned = agents.find((agent) => agent.id === c.ai_agent_id);
            const choices =
              c.ai_agent_id && !agents.some((agent) => agent.id === c.ai_agent_id)
                ? [{ id: c.ai_agent_id, name: "Assigned agent" }, ...agents]
                : agents;
            return (
            <Card
              key={c.channel}
              className="flex flex-col justify-between border border-border bg-card p-5 "
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ChannelIcon channel={c.channel} className="h-9 w-9" />
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{c.label}</p>
                      <p className="text-[11px] text-stone-500">
                        {!c.enabled
                          ? "Disabled"
                          : assigned
                            ? `Answered by ${assigned.name}`
                            : "Receiving messages"}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={c.enabled}
                    disabled={!canManage || toggle.isPending}
                    onCheckedChange={(enabled) => toggle.mutate({ channel: c.channel, enabled })}
                    aria-label={`${c.enabled ? "Disable" : "Enable"} ${c.label}`}
                  />
                </div>
                <p className="mt-3 line-clamp-3 text-xs text-stone-500">{c.setup_notes}</p>
                {c.channel !== "voicemail" && (
                  <div className="mt-3 space-y-1.5">
                    <label htmlFor={`agent-${c.channel}`} className="text-[11px] font-medium text-stone-400">
                      AI agent that replies
                    </label>
                    <select
                      id={`agent-${c.channel}`}
                      value={c.ai_agent_id ?? ""}
                      disabled={!canManage || assignAgent.isPending}
                      onChange={(e) => assignAgent.mutate({ channel: c.channel, agentId: e.target.value })}
                      className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground"
                    >
                      <option value="">None — your team replies from the inbox</option>
                      {choices.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name}
                        </option>
                      ))}
                    </select>
                    {agentsQuery.isSuccess && agents.length === 0 && (
                      <p className="text-[11px] text-stone-500">
                        <Link href="/agents" className="underline">
                          Create an AI agent
                        </Link>{" "}
                        and it will show up in this list.
                      </p>
                    )}
                  </div>
                )}
                {c.enabled && !c.ai_agent_id && c.channel !== "voicemail" && (
                  <p role="status" className="mt-2 rounded-lg bg-amber-50 p-2 text-[11.5px] text-amber-900">
                    No AI agent answers here yet, so people who write get no reply until your team does. Choose one
                    in the list above.
                  </p>
                )}
                {c.credentials_set.length > 0 && (
                  <p className="mt-2 text-[11px] text-stone-400">
                    Stored credentials: {c.credentials_set.join(", ")}
                  </p>
                )}
              </div>
              <div className="mt-4">
                <Button size="sm" variant="outline" className="text-xs" onClick={() => setEditing(c)}>
                  <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                  {canManage ? "Configure and webhook details" : "View webhook details"}
                </Button>
              </div>
            </Card>
            );
          })}
        </div>
        </div>
      )}

      {editing && (
        <ChannelSettingsDialog
          key={`${editing.channel}-${editing.public_key ?? "new"}-${editing.credentials_set.join()}`}
          settings={channels.find((c) => c.channel === editing.channel) ?? editing}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
        />
      )}
    </div>
  );
}
