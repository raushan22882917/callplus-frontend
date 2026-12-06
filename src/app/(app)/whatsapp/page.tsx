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
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, LayoutTemplate, MessageSquare, Phone } from "lucide-react";
import { apiWhatsAppSignupConfig } from "@/lib/api/oauth";
import { WhatsAppSignupCard } from "@/components/integrations/whatsapp-signup";
import { WhatsAppNumberControls } from "@/components/whatsapp/number-controls";
import { apiGetConnectionHealth } from "@/lib/api/connection-health";

function CopyIdButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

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

  const numbersSection = accountsQuery.isLoading ? (
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-card/60" />
      ))}
    </div>
  ) : accounts.length === 0 ? (
    !embeddedSignup ? (
      <EmptyState
        art="whatsapp"
        title="No WhatsApp number connected"
        description="Connect a number from your Meta Business account to send reminders and confirmations, and to chat with customers."
        action={connectButton}
      />
    ) : (
      <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
          <MessageSquare className="h-5 w-5" />
        </span>
        <h3 className="mt-4 text-[15px] font-medium text-foreground">No WhatsApp number connected yet</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
          Use the WhatsApp Business setup card to link your number in about 5 minutes.
        </p>
      </div>
    )
  ) : (
    <ul className="space-y-4">
      {accounts.map((acc) => {
        const waStatus = statusOf(acc.id);
        const waHealth = healthOf(acc.id);
        return (
          <li
            key={acc.id}
            className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-border/90"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-500">
                  <Phone className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold tracking-tight tabular-nums text-foreground">
                    {acc.display_phone_number}
                  </p>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">Added {formatDate(acc.created_at)}</p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-1">
                <StatusDot status={waStatus.status} label={waStatus.label} />
              </span>
            </div>

            {waHealth?.state === "failed" ? (
              <p role="alert" className="mt-3.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-red-700 dark:text-red-300">
                {waHealth.message} No WhatsApp messages can be sent until you do.
                {embeddedSignup
                  ? " Click Connect WhatsApp with Facebook and pick this same number: it updates in place, keeping its settings. Or disconnect it below."
                  : ""}
              </p>
            ) : null}

            <dl className="mt-4 grid gap-3 rounded-lg border border-border/70 bg-muted/35 p-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Phone number ID
                  </dt>
                  <dd className="mt-0.5 truncate font-mono text-[12.5px] text-foreground">
                    {acc.phone_number_id}
                  </dd>
                </div>
                <CopyIdButton label="Phone number ID" value={acc.phone_number_id} />
              </div>
              <div className="flex items-center justify-between gap-2 sm:border-l sm:border-border/70 sm:pl-3">
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Business account ID
                  </dt>
                  <dd className="mt-0.5 truncate font-mono text-[12.5px] text-foreground">
                    {acc.waba_id}
                  </dd>
                </div>
                <CopyIdButton label="Business account ID" value={acc.waba_id} />
              </div>
            </dl>

            <WhatsAppNumberControls account={acc} canManage={canManage} />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="WhatsApp"
        count={accountsQuery.isLoading ? undefined : accounts.length}
        description="The WhatsApp numbers your agents reply from, through Meta's official Cloud API."
        askAi="Help me write WhatsApp message templates that Meta will approve, for lead follow-up and appointment reminders."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/inbox?channel=whatsapp">WhatsApp inbox</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/whatsapp/templates">Message templates</Link>
            </Button>
            {connectButton}
          </>
        }
      />

      {embeddedSignup ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.85fr)] xl:items-start">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-medium uppercase tracking-wider text-muted-foreground">
                Connected numbers
              </h2>
              {!accountsQuery.isLoading && (
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  {accounts.length} {accounts.length === 1 ? "number" : "numbers"}
                </span>
              )}
            </div>
            {numbersSection}
          </div>

          <div className="space-y-4 xl:sticky xl:top-20">
            <WhatsAppSignupCard canManage={canManage} />
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/whatsapp/templates"
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-border/90 hover:bg-muted/30"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <LayoutTemplate className="h-4 w-4 text-primary" />
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-foreground">Templates</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">Meta-approved messages</p>
                </div>
              </Link>
              <Link
                href="/inbox?channel=whatsapp"
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-border/90 hover:bg-muted/30"
              >
                <div className="flex items-center justify-between text-muted-foreground">
                  <MessageSquare className="h-4 w-4 text-emerald-500" />
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <div className="mt-3">
                  <p className="text-[13px] font-medium text-foreground">WhatsApp inbox</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">Live customer chats</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        numbersSection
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
              <p className="rounded-md border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
                No Meta app yet?{" "}
                <a
                  href="https://developers.facebook.com/apps"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground underline underline-offset-2"
                >
                  Open Meta for Developers
                </a>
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
                <p className="text-xs text-muted-foreground">
                  The WhatsApp number your customers will message, with country code, like +919876543210. It must not be active on the normal WhatsApp app.
                </p>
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
                <p className="text-xs text-muted-foreground">
                  Meta app → WhatsApp → API Setup. It is the long number shown under your sending number (not the phone number itself).
                </p>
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
                <p className="text-xs text-muted-foreground">Same API Setup page, labelled &ldquo;WhatsApp Business Account ID&rdquo;.</p>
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
                <p className="text-xs text-muted-foreground">
                  Meta Business Settings → Users → System users → Generate token (permission: whatsapp_business_messaging). The temporary token on API Setup stops working after 24 hours.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsConnectOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={connectMutation.isPending}>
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
