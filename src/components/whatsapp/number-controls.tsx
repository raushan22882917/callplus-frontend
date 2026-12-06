"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Unplug } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { apiDisconnectWhatsAppAccount, apiGetAIAgents, apiUpdateWhatsAppAccount } from "@/lib/api/endpoints";
import { getApiErrorMessage } from "@/lib/api/client";
import type { WhatsAppAccount } from "@/lib/types/api";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STAFF_ONLY = "__staff";

/** Who answers this WhatsApp number, plus disconnect. */
export function WhatsAppNumberControls({ account, canManage }: { account: WhatsAppAccount; canManage: boolean }) {
  const qc = useQueryClient();
  const agents = useQuery({ queryKey: ["ai-agents"], queryFn: apiGetAIAgents });
  const refresh = () => qc.invalidateQueries({ queryKey: ["whatsapp-accounts"] });

  const update = useMutation({
    mutationFn: (agentId: string | null) => apiUpdateWhatsAppAccount(account.id, { ai_agent_id: agentId }),
    onSuccess: (a) => {
      refresh();
      toast.success(a.ai_agent_id ? "The AI agent will now answer this number" : "Only your team will answer this number");
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const disconnect = useMutation({
    mutationFn: () => apiDisconnectWhatsAppAccount(account.id),
    onSuccess: () => {
      refresh();
      toast.success("WhatsApp number disconnected");
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const list = (agents.data || []).filter((a) => a.status !== "disabled");
  const none = !account.ai_agent_id;
  return (
    <div className="mt-4 border-t border-border/70 pt-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <label className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
            <Bot className="h-3.5 w-3.5 text-primary" /> Who answers messages
          </label>
          <Select
            value={account.ai_agent_id || STAFF_ONLY}
            disabled={!canManage || update.isPending}
            onValueChange={(v) => update.mutate(v === STAFF_ONLY ? null : v)}
          >
            <SelectTrigger className="h-9 text-[13px]">
              <SelectValue placeholder="Choose an AI agent" />
            </SelectTrigger>
            <SelectContent>
              {list.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  AI agent: {a.name}
                </SelectItem>
              ))}
              <SelectItem value={STAFF_ONLY}>Only my team (no AI replies)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {canManage && (
          <Button
            variant="ghost"
            size="sm"
            className="h-9 shrink-0 px-3 text-[12px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            disabled={disconnect.isPending}
            onClick={() => {
              if (confirm(`Disconnect ${account.display_phone_number}? Past chats stay in your Inbox.`)) disconnect.mutate();
            }}
          >
            {disconnect.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Unplug className="mr-1.5 h-3.5 w-3.5" />}
            Disconnect
          </Button>
        )}
      </div>
      {none && (
        <p className="mt-2.5 rounded-md border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-[12px] text-amber-600 dark:text-amber-300">
          No AI agent is answering. Customers only get replies when your team answers from the Inbox.
        </p>
      )}
    </div>
  );
}
