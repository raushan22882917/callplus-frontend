"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetBlockedCallers,
  apiCreateBlockedCaller,
  apiDeleteBlockedCaller,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShieldAlert, Plus, RefreshCw, Search, PhoneOff, CheckCircle2, ShieldCheck, Zap, Users } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function BlocklistPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const { openAssistantDrawer } = useAssistantDrawerStore();

  const [searchTerm, setSearchTerm] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form states
  const [phoneNumber, setPhoneNumber] = useState("");
  const [reason, setReason] = useState("Robocall spam / harassment");

  const blockedQuery = useQuery({
    queryKey: ["blocked-callers", currentTenant?.id],
    queryFn: apiGetBlockedCallers,
    enabled: !!currentTenant?.id,
  });

  const blockMutation = useMutation({
    mutationFn: apiCreateBlockedCaller,
    onSuccess: (caller) => {
      toast.success("Phone number blocked", { description: caller.e164_number });
      queryClient.invalidateQueries({ queryKey: ["blocked-callers"] });
      setIsAddOpen(false);
      setPhoneNumber("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to block number", {
        description: getApiErrorMessage(err, "Check the phone number includes the country code, like +91…"),
      });
    },
  });

  const unblockMutation = useMutation({
    mutationFn: apiDeleteBlockedCaller,
    onSuccess: () => {
      toast.success("Number unblocked and restored");
      queryClient.invalidateQueries({ queryKey: ["blocked-callers"] });
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to unblock number", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const handleBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) return;
    blockMutation.mutate({
      e164_number: phoneNumber.trim(),
      reason: reason.trim() || undefined,
    });
  };

  const callers = blockedQuery.data || [];
  const manualCount = callers.filter((c) => c.reason === "manual" || !c.reason?.toLowerCase().includes("spam")).length;
  const autoCount = callers.filter((c) => c.reason?.toLowerCase().includes("spam")).length;
  const spamProtectionActive = currentTenant?.spam_protection_enabled ?? false;

  const filteredCallers = callers.filter((c) => {
    const q = searchTerm.toLowerCase();
    return (
      c.e164_number.toLowerCase().includes(q) ||
      c.reason?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Blocklist" description={<>Numbers that are not allowed to call you.</>} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Analyze our inbound blocked callers list, detect pattern-based spam bursts, and advise on optimal anti-robocall firewall thresholds."
              )
            }
          >Ask AI</Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => blockedQuery.refetch()}
            className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
          {hasPermission("calls.manage") && (
            <Button
              size="sm"
              onClick={() => setIsAddOpen(true)}
              className="bg-primary hover:bg-primary/85 text-white text-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Block Caller
            </Button>
          )}
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Total Blocked</span>
            <PhoneOff className="h-4 w-4 text-stone-400" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
            {callers.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Banned caller IDs</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Spam Protection</span>
            <ShieldCheck className={`h-4 w-4 ${spamProtectionActive ? "text-emerald-500" : "text-stone-400"}`} />
          </div>
          <p className={`text-[22px] font-semibold tracking-[-0.02em] ${spamProtectionActive ? "text-emerald-600" : "text-stone-500"}`}>
            {spamProtectionActive ? "Active" : "Disabled"}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">{spamProtectionActive ? "Auto-deflect spammers" : "Tenant protection inactive"}</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Manual Entries</span>
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
            {manualCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Staff-added blocks</p>
        </Card>

        <Card className="bg-card border border-border p-4">
          <div className="flex items-center justify-between text-stone-500 mb-1">
            <span className="text-[12px] font-medium">Auto-Flagged</span>
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">
            {autoCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Spam detection rules</p>
        </Card>
      </div>

      {/* Search Bar */}
      <Card className="bg-card border border-border p-3.5">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
          <Input
            placeholder="Search blocked phone numbers or rejection reasons..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 pl-9 text-xs border-stone-200 focus:border-stone-400"
          />
        </div>
      </Card>

      {/* Blocked Callers Table */}
      <Card className="bg-card border border-border overflow-hidden">
        {blockedQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
            <Spinner className="h-5 w-5 animate-spin text-red-500" />
            <span className="text-xs">Loading firewall rules...</span>
          </div>
        ) : filteredCallers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
            <CheckCircle2 className="h-10 w-10 stroke-1 text-stone-400 mb-3" />
            <p className="text-sm font-medium text-stone-800">Blocklist is empty</p>
            <p className="text-xs text-stone-500 max-w-sm mt-1">
              No numbers currently restricted by tenant inbound firewalls.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50/70 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">BLOCKED CALLER ID</th>
                  <th className="px-4 py-3 font-medium">REJECTION REASON</th>
                  <th className="px-4 py-3 font-medium">TIMESTAMP</th>
                  <th className="px-4 py-3 font-medium text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredCallers.map((caller) => (
                  <tr key={caller.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <PhoneOff className="h-3.5 w-3.5 text-red-500" />
                        <span className="font-bold text-stone-900 font-mono">
                          {caller.e164_number}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-sans text-stone-600">
                      {caller.reason || "General unwanted nuisance"}
                    </td>
                    <td className="px-4 py-3.5 text-stone-500 text-[11px]">
                      {formatDate(caller.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {hasPermission("calls.manage") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm(`Remove block for ${caller.e164_number}?`)) {
                              unblockMutation.mutate(caller.id);
                            }
                          }}
                          className="h-7 px-2 text-xs text-stone-500 hover:text-red-600 hover:bg-red-50 font-sans"
                        >
                          Unblock
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Block Caller Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleBlock}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-stone-900">
                <ShieldAlert className="h-4 w-4 text-red-500" />
                Add Phone Number to Blocklist
              </DialogTitle>
              <DialogDescription className="text-xs">
                Inbound calls from this number will immediately terminate with SIP 486 (Busy).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Phone Number (E.164) *</Label>
                <Input
                  placeholder="+919876543210"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="font-mono text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Rejection Reason</Label>
                <Input
                  placeholder="e.g. Automated spam robocall, nuisance harassment"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={blockMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs"
              >
                {blockMutation.isPending ? "Adding..." : "Add to Blocklist"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
