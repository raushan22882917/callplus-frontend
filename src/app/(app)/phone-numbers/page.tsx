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
import { apiDeletePhoneNumber, apiListNumberRequests } from "@/lib/api/number-requests";
import type { PhoneNumber } from "@/lib/types/api";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge, StatusDot } from "@/components/ui/badge";
import { RequestNumberDialog, YourRequests } from "@/components/phone-numbers/number-requests";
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
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [removing, setRemoving] = useState<PhoneNumber | null>(null);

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

  const requestsQuery = useQuery({
    queryKey: ["number-requests", currentTenant?.id],
    queryFn: apiListNumberRequests,
    enabled: !!currentTenant?.id,
  });

  const removeMutation = useMutation({
    mutationFn: (pn: PhoneNumber) => apiDeletePhoneNumber(pn.id),
    onSuccess: (_, pn) => {
      toast.success(pn.platform_owned ? "Number given back to CallPlus" : "Number removed", {
        description: `Calls to ${pn.e164_number} no longer reach your workspace.`,
      });
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      queryClient.invalidateQueries({ queryKey: ["number-requests"] });
      setRemoving(null);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not remove the number", { description: getApiErrorMessage(err) });
    },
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
  const requests = requestsQuery.data || [];
  const addButtons = canManage ? (
    <>
      <Button size="sm" variant="outline" onClick={() => setIsRegisterOpen(true)}>
        Add your own Exotel number
      </Button>
      <Button size="sm" onClick={() => setIsRequestOpen(true)}>
        Request a number
      </Button>
    </>
  ) : null;

  return (
    <div>
      <PageHeader
        title="Phone numbers"
        count={phoneNumbersQuery.isLoading ? undefined : phoneNumbers.length}
        description="The numbers your callers dial. Get one from CallPlus or add your own Exotel number, then point each at an agent or leave it for your team."
        askAi="Look at my phone numbers and which agent answers each one. Anything I should change?"
        actions={addButtons}
      />

      <YourRequests requests={requests} canManage={canManage} />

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
          description="Request a number and CallPlus will assign one to you, or connect your own Exotel account and add your ExoPhone. Calls go to the agent you choose."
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
                {canManage && <TableHead className="text-right">Actions</TableHead>}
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
                    <TableCell className="text-stone-600">
                      {pn.platform_owned ? (
                        <Badge variant="info">Provided by CallPlus</Badge>
                      ) : (
                        <span className="capitalize">{pn.provider}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-stone-600">{formatDate(pn.created_at)}</TableCell>
                    <TableCell>
                      <StatusDot status="active" />
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRemoving(pn)}
                          aria-label={`${pn.platform_owned ? "Give back" : "Remove"} ${pn.e164_number}`}
                        >
                          {pn.platform_owned ? "Give back" : "Remove"}
                        </Button>
                      </TableCell>
                    )}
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
              <DialogTitle>Add your own Exotel number</DialogTitle>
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

      <RequestNumberDialog open={isRequestOpen} onOpenChange={setIsRequestOpen} />

      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {removing?.platform_owned ? "Give back" : "Remove"} <span className="tabular-nums">{removing?.e164_number}</span>?
            </DialogTitle>
            <DialogDescription>
              {removing?.platform_owned
                ? "The number goes back to CallPlus and calls to it stop reaching you. You can request a new number later, but you may not get this one back."
                : "Calls to this number stop reaching your workspace. The number stays in your Exotel account."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={removeMutation.isPending}
              onClick={() => removing && removeMutation.mutate(removing)}
            >
              {removeMutation.isPending ? "Removing..." : removing?.platform_owned ? "Give back" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
