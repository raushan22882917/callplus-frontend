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
    <div className="mt-4 space-y-2">
      <label className="flex items-center gap-1.5 text-[11px] font-medium text-stone-600">
        <Bot className="h-3.5 w-3.5 text-stone-500" /> Who answers messages
      </label>
      <Select
        value={account.ai_agent_id || STAFF_ONLY}
        disabled={!canManage || update.isPending}
        onValueChange={(v) => update.mutate(v === STAFF_ONLY ? null : v)}
      >
        <SelectTrigger className="h-8 text-xs">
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
      {none && (
        <p className="text-[11px] text-amber-600">
          No AI agent is answering. Customers only get replies when your team answers from the Inbox.
        </p>
      )}
      {canManage && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-[11px] text-stone-500 hover:text-rose-600"
          disabled={disconnect.isPending}
          onClick={() => {
            if (confirm(`Disconnect ${account.display_phone_number}? Past chats stay in your Inbox.`)) disconnect.mutate();
          }}
        >
          {disconnect.isPending ? <Spinner className="mr-1 h-3 w-3 animate-spin" /> : <Unplug className="mr-1 h-3 w-3" />}
          Disconnect number
        </Button>
      )}
    </div>
  );
}
