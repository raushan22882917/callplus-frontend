"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGetWhatsAppAccounts, apiCreateWhatsAppAccount } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusDot } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/app/empty-state";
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
import Link from "next/link";
import { apiWhatsAppSignupConfig } from "@/lib/api/oauth";
import { WhatsAppSignupCard } from "@/components/integrations/whatsapp-signup";
import { WhatsAppNumberControls } from "@/components/whatsapp/number-controls";
import { apiGetConnectionHealth } from "@/lib/api/connection-health";

export default function WhatsAppPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();

  const [isConnectOpen, setIsConnectOpen] = useState(false);

  // Form states
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [displayPhone, setDisplayPhone] = useState("");
  const [accessToken, setAccessToken] = useState("");

  const accountsQuery = useQuery({
    queryKey: ["whatsapp-accounts", currentTenant?.id],
    queryFn: apiGetWhatsAppAccounts,
    enabled: !!currentTenant?.id,
  });

  // When the platform runs Meta Embedded Signup, tenants connect with Facebook
  // instead of pasting a token; the manual form stays only as a fallback.
  const signupConfig = useQuery({
    queryKey: ["wa-signup-config"],
    queryFn: apiWhatsAppSignupConfig,
    enabled: !!currentTenant?.id,
    retry: false,
  });
  const embeddedSignup = signupConfig.data?.configured === true;

  // Ask Meta whether the saved token still works, so an expired one never shows as "Connected".
  const health = useQuery({
    queryKey: ["connection-health", currentTenant?.id],
    queryFn: () => apiGetConnectionHealth(),
    enabled: !!currentTenant?.id && (accountsQuery.data?.length ?? 0) > 0,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  // Each number has its own answer ("whatsapp:<id>"), so one expired number never marks the others broken.
  const healthOf = (id: string) => health.data?.results.find((r) => r.id === `whatsapp:${id}`);
  const statusOf = (id: string) => {
    const h = healthOf(id);
    if (health.isLoading) return { status: "pending", label: "Checking with Meta" };
    if (h?.state === "working") return { status: "connected", label: "Connected" };
    if (h?.state === "failed") return { status: "expired", label: "Not working" };
    return { status: "review", label: "Not verified" };
  };

  const connectMutation = useMutation({
    mutationFn: apiCreateWhatsAppAccount,
    onSuccess: (acc) => {
      toast.success("WhatsApp number connected", {
        description: acc.display_phone_number,
      });
      queryClient.invalidateQueries({ queryKey: ["whatsapp-accounts"] });
      setIsConnectOpen(false);
      setPhoneNumberId("");
      setWabaId("");
      setDisplayPhone("");
      setAccessToken("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Could not connect the number", {
        description: getApiErrorMessage(err, "Check your WhatsApp (Meta) details and try again."),
      });
    },
  });

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumberId || !wabaId || !displayPhone || !accessToken) {
      toast.error("Fill in all four fields to connect.");
      return;
    }

    connectMutation.mutate({
      phone_number_id: phoneNumberId.trim(),
      waba_id: wabaId.trim(),
      display_phone_number: displayPhone.trim(),
      access_token: accessToken.trim(),
    });
  };

  const accounts = accountsQuery.data || [];

  const canManage = hasPermission("conversations.manage");
  const connectButton = canManage && !embeddedSignup ? (
    <Button size="sm" onClick={() => setIsConnectOpen(true)}>
      Connect a number
    </Button>
  ) : null;

  return (
    <div>
      <PageHeader
        title="WhatsApp"
        count={accountsQuery.isLoading ? undefined : accounts.length}
        description="The WhatsApp numbers your agents reply from, through Meta's official Cloud API."
        askAi="Help me write WhatsApp message templates that Meta will approve, for lead follow-up and appointment reminders."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/whatsapp/templates">Message templates</Link>
            </Button>
            {connectButton}
          </>
        }
      />

      {embeddedSignup && <WhatsAppSignupCard canManage={canManage} />}

      {accountsQuery.isLoading ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse border-b border-border bg-stone-50/60 last:border-b-0" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        !embeddedSignup && (
          <EmptyState
          art="whatsapp"
            title="No WhatsApp number connected"
            description="Connect a number from your Meta Business account to send reminders and confirmations, and to chat with customers."
            action={connectButton}
          />
        )
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {accounts.map((acc) => {
            const waStatus = statusOf(acc.id);
            const waHealth = healthOf(acc.id);
            return (
            <li key={acc.id} className="px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium tabular-nums">{acc.display_phone_number}</p>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">Added {formatDate(acc.created_at)}</p>
                </div>
                <StatusDot status={waStatus.status} label={waStatus.label} />
              </div>
              {waHealth?.state === "failed" ? (
                <p role="alert" className="mt-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12.5px] text-red-800 dark:text-red-300">
                  {waHealth.message} No WhatsApp messages can be sent until you do.
                  {embeddedSignup ? " Click Connect WhatsApp with Facebook above and pick this same number: it is updated in place, keeping its settings. Or, if you no longer use it, disconnect it below." : ""}
                </p>
              ) : null}
              <dl className="mt-3 grid gap-x-8 gap-y-1 text-[12.5px] sm:grid-cols-2">
                <div className="flex gap-2">
                  <dt className="text-muted-foreground">Phone number ID</dt>
                  <dd className="min-w-0 truncate font-mono text-[12px] text-stone-700">{acc.phone_number_id}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-muted-foreground">Business account ID</dt>
                  <dd className="min-w-0 truncate font-mono text-[12px] text-stone-700">{acc.waba_id}</dd>
                </div>
              </dl>
              <WhatsAppNumberControls account={acc} canManage={canManage} />
            </li>
            );
          })}
        </ul>
      )}

      {/* Connect Account Modal */}
      <Dialog open={isConnectOpen} onOpenChange={setIsConnectOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleConnect}>
            <DialogHeader>
              <DialogTitle>Connect a WhatsApp number</DialogTitle>
              <DialogDescription>Fill these four values from your Meta WhatsApp app. Each box below says where to find it.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <p className="rounded-md bg-stone-50 p-3 text-xs text-stone-600">
                No Meta app yet?{" "}
                <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer" className="font-medium text-stone-900 underline underline-offset-2">Open Meta for Developers</a>
                , create an app, add WhatsApp, then copy the values below. Your token is stored encrypted and never shown again.
              </p>
              <div className="space-y-1.5">
                <Label>Phone number</Label>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  placeholder="+919876543210"
                  value={displayPhone}
                  onChange={(e) => setDisplayPhone(e.target.value)}
                 
                  required
                />
                <p className="text-xs text-stone-500">The WhatsApp number your customers will message, with country code, like +919876543210. It must not be active on the normal WhatsApp app.</p>
              </div>

              <div className="space-y-1.5">
                <Label>Phone number ID</Label>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  placeholder="e.g. 104928374829103"
                  value={phoneNumberId}
                  onChange={(e) => setPhoneNumberId(e.target.value)}
                 
                  required
                />
                <p className="text-xs text-stone-500">Meta app → WhatsApp → API Setup. It is the long number shown under your sending number (not the phone number itself).</p>
              </div>

              <div className="space-y-1.5">
                <Label>Business account ID</Label>
                <Input
                  autoComplete="off"
                  data-1p-ignore
                  data-lpignore="true"
                  placeholder="e.g. 984729104820194"
                  value={wabaId}
                  onChange={(e) => setWabaId(e.target.value)}
                 
                  required
                />
                <p className="text-xs text-stone-500">Same API Setup page, labelled “WhatsApp Business Account ID”.</p>
              </div>

              <div className="space-y-1.5">
                <Label>Access token (permanent)</Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  data-1p-ignore
                  data-lpignore="true"
                  placeholder="EAAG..."
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                 
                  required
                />
                <p className="text-xs text-stone-500">Meta Business Settings → Users → System users → Generate token (permission: whatsapp_business_messaging). The temporary token on API Setup stops working after 24 hours.</p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsConnectOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={connectMutation.isPending}
              >
                {connectMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Checking...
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
