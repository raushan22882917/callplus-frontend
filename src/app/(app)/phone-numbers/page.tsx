"use client";

import { languageLabel } from "@/lib/sarvam";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetPhoneNumbers,
  apiRegisterPhoneNumber,
  apiGetAIAgents,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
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
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";

export default function PhoneNumbersPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  // Register form state
  const [byoNumber, setByoNumber] = useState("");
  const [byoAgentId, setByoAgentId] = useState("");

  const phoneNumbersQuery = useQuery({
    queryKey: ["phone-numbers", currentTenant?.id],
    queryFn: apiGetPhoneNumbers,
    enabled: !!currentTenant?.id,
  });

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id,
  });

  const registerMutation = useMutation({
    mutationFn: apiRegisterPhoneNumber,
    onSuccess: (pn) => {
      toast.success("Phone number registered", {
        description: `${pn.e164_number} connected successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      setIsRegisterOpen(false);
      setByoNumber("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Registration failed", {
        description: getApiErrorMessage(err, "Check the phone number includes the country code, like +91…"),
      });
    },
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!byoNumber.trim()) return;
    registerMutation.mutate({
      e164_number: byoNumber.trim(),
      ai_agent_id: byoAgentId || null,
      provider: "exotel",
    });
  };

  const phoneNumbers = phoneNumbersQuery.data || [];
  const agents = agentsQuery.data || [];

  const canManage = hasPermission("agents.manage");
  const addButtons = canManage ? (
    <>
      <Button size="sm" onClick={() => setIsRegisterOpen(true)}>
        Add Exotel number
      </Button>
    </>
  ) : null;

  return (
    <div>
      <PageHeader
        title="Phone numbers"
        count={phoneNumbersQuery.isLoading ? undefined : phoneNumbers.length}
        description="The numbers your callers dial. Point each one at an agent, or leave it for your team to answer."
        askAi="Look at my phone numbers and which agent answers each one. Anything I should change?"
        actions={addButtons}
      />

      {phoneNumbersQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : phoneNumbers.length === 0 ? (
        <EmptyState
          art="phone"
          title="No phone numbers yet"
          description="Add your business's Exotel number. Calls to it will go to the agent you choose."
          action={canManage ? <div className="flex gap-2">{addButtons}</div> : null}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Number</TableHead>
                <TableHead>Answered by</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Added</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {phoneNumbers.map((pn) => {
                const assignedAgent = agents.find((a) => a.id === pn.ai_agent_id);
                return (
                  <TableRow key={pn.id}>
                    <TableCell className="font-medium tabular-nums">{pn.e164_number}</TableCell>
                    <TableCell>
                      {assignedAgent ? assignedAgent.name : <span className="text-stone-400">Your team (no agent)</span>}
                    </TableCell>
                    <TableCell className="capitalize text-stone-600">{pn.provider}</TableCell>
                    <TableCell className="text-stone-600">{formatDate(pn.created_at)}</TableCell>
                    <TableCell>
                      <StatusDot status="active" />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* BYO Register Dialog */}
      <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleRegister}>
            <DialogHeader>
              <DialogTitle>Add Exotel number</DialogTitle>
              <DialogDescription>Connect a number (ExoPhone) from your Exotel account and choose who answers it.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-xs text-stone-500">
                Connect Exotel first under Integrations, then add the number as it appears in Exotel (for example +918071234567).
              </p>

              <div className="space-y-1.5">
                <Label>Phone number (with country code)</Label>
                <Input
                  placeholder="+918071234567"
                  value={byoNumber}
                  onChange={(e) => setByoNumber(e.target.value)}
                  
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Answered by</Label>
                <select
                  value={byoAgentId}
                  onChange={(e) => setByoAgentId(e.target.value)}
                  className="h-8 w-full rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                >
                  <option value="">Your team (no agent)</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name} ({languageLabel(ag.language)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRegisterOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  "Connect number"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
