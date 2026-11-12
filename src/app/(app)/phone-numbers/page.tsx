"use client";

import { languageLabel } from "@/lib/sarvam";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetPhoneNumbers,
  apiRegisterPhoneNumber,
  apiGetAvailablePhoneNumbers,
  apiProvisionPhoneNumber,
  apiGetAIAgents,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { AvailablePhoneNumber } from "@/lib/types/api";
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
import { Search } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";

export default function PhoneNumbersPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isProvisionOpen, setIsProvisionOpen] = useState(false);

  // Register form state
  const [byoNumber, setByoNumber] = useState("");
  const [byoProvider, setByoProvider] = useState<"twilio" | "exotel">("twilio");
  const [byoAgentId, setByoAgentId] = useState("");

  // Provision search state
  const [country, setCountry] = useState("US");
  const [areaCode, setAreaCode] = useState("");
  const [provisionAgentId, setProvisionAgentId] = useState("");
  const [searchResults, setSearchResults] = useState<AvailablePhoneNumber[]>([]);
  const [isSearching, setIsSearching] = useState(false);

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

  const provisionMutation = useMutation({
    mutationFn: apiProvisionPhoneNumber,
    onSuccess: (pn) => {
      toast.success("Phone number provisioned", {
        description: `${pn.e164_number} is now active.`,
      });
      queryClient.invalidateQueries({ queryKey: ["phone-numbers"] });
      setIsProvisionOpen(false);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Provisioning failed", {
        description: getApiErrorMessage(err, "Number could not be acquired."),
      });
    },
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!byoNumber.trim()) return;
    registerMutation.mutate({
      e164_number: byoNumber.trim(),
      ai_agent_id: byoAgentId || null,
      provider: byoProvider,
    });
  };

  const handleSearchAvailable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    try {
      const results = await apiGetAvailablePhoneNumbers(country, areaCode || undefined);
      setSearchResults(results);
    } catch (e) {
      const err = e as ApiErrorLike;
      toast.error("Search failed", {
        description: getApiErrorMessage(err, "Could not fetch inventory."),
      });
    } finally {
      setIsSearching(false);
    }
  };

  const phoneNumbers = phoneNumbersQuery.data || [];
  const agents = agentsQuery.data || [];

  const canManage = hasPermission("agents.manage");
  const openProvision = () => {
    setIsProvisionOpen(true);
    if (searchResults.length === 0) {
      apiGetAvailablePhoneNumbers("US").then(setSearchResults).catch(() => {});
    }
  };
  const addButtons = canManage ? (
    <>
      <Button size="sm" variant="outline" onClick={() => setIsRegisterOpen(true)}>
        Use my own number
      </Button>
      <Button size="sm" onClick={openProvision}>
        Buy a number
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
          description="Buy a new number, or bring one you already have with Twilio. Calls to it will go to the agent you choose."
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
              <DialogTitle>Use my own number</DialogTitle>
              <DialogDescription>Connect a number you already have with your carrier or Twilio account.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Which carrier is the number with?</Label>
                <div role="group" aria-label="Carrier" className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs">
                  {(
                    [
                      ["twilio", "Twilio"],
                      ["exotel", "Exotel (India)"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={byoProvider === value}
                      onClick={() => setByoProvider(value)}
                      className={`rounded-md px-3 py-1.5 font-medium ${byoProvider === value ? "bg-primary text-white" : "text-stone-500"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {byoProvider === "exotel" ? (
                  <p className="text-xs text-stone-500">
                    Connect Exotel first under Integrations, then add the number as it appears in Exotel (for example +918071234567).
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Phone number (with country code)</Label>
                <Input
                  placeholder="+919876543210"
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

      {/* Provision New Number Dialog */}
      <Dialog open={isProvisionOpen} onOpenChange={setIsProvisionOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Buy a number</DialogTitle>
            <DialogDescription>Search for a local or toll-free number and choose which agent answers it.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSearchAvailable} className="flex gap-2 pt-2">
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-8 rounded-md border border-input bg-card px-2.5 text-[13px] focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
            >
              <option value="US">United States (US)</option>
              <option value="IN">India (IN)</option>
              <option value="GB">United Kingdom (GB)</option>
              <option value="CA">Canada (CA)</option>
            </select>
            <Input
              placeholder="Area code, e.g. 415"
              value={areaCode}
              onChange={(e) => setAreaCode(e.target.value)}
              
            />
            <Button
              type="submit"
              disabled={isSearching}
            >
              {isSearching ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            </Button>
          </form>

          <div className="space-y-1.5 pt-2">
            <Label>Answered by</Label>
            <select
              value={provisionAgentId}
              onChange={(e) => setProvisionAgentId(e.target.value)}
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

          <div className="max-h-60 overflow-y-auto divide-y divide-border rounded-md border border-border mt-2">
            {searchResults.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No numbers to show. Try another area code.
              </p>
            ) : (
              searchResults.map((item) => (
                <div
                  key={item.phone_number}
                  className="flex items-center justify-between p-2.5 hover:bg-stone-100/60 transition-colors"
                >
                  <div>
                    <p className="text-[13px] font-medium tabular-nums">
                      {item.phone_number}
                    </p>
                    <p className="text-[12px] text-muted-foreground">
                      {item.locality || item.region || "Toll-free"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={provisionMutation.isPending}
                    onClick={() =>
                      provisionMutation.mutate({
                        phone_number: item.phone_number,
                        ai_agent_id: provisionAgentId || null,
                      })
                    }
                  >
                    Acquire
                  </Button>
                </div>
              ))
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsProvisionOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
