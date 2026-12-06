"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetPaymentLinks,
  apiCreatePaymentLink,
  apiGetCustomers,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Mail,
  MessageSquare,
  PhoneCall,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header";

type GatewayProvider = "platform_razorpay" | "custom_razorpay" | "stripe" | "cashfree";

interface GatewayConfig {
  provider: GatewayProvider;
  keyId: string;
  webhookSecret: string;
  connectCall: boolean;
  connectWhatsApp: boolean;
  connectEmail: boolean;
}

const DEFAULT_GW: GatewayConfig = {
  provider: "platform_razorpay",
  keyId: "",
  webhookSecret: "",
  connectCall: true,
  connectWhatsApp: true,
  connectEmail: true,
};

const PROVIDERS: { id: GatewayProvider; name: string; subtitle: string }[] = [
  { id: "platform_razorpay", name: "CallPlus Razorpay (Default)", subtitle: "Instant UPI, cards & netbanking — zero setup" },
  { id: "custom_razorpay", name: "Your own Razorpay", subtitle: "Use your own Razorpay Key ID & Secret" },
  { id: "cashfree", name: "Cashfree Payments", subtitle: "Indian UPI, cards & payment links" },
  { id: "stripe", name: "Stripe", subtitle: "Global cards & USD/INR checkout" },
];

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Gateway configuration state (persisted per workspace)
  const gwStorageKey = `callplus:gw:${currentTenant?.id ?? "default"}`;
  const [gw, setGw] = useState<GatewayConfig>(DEFAULT_GW);
  const [gwDraft, setGwDraft] = useState<GatewayConfig>(DEFAULT_GW);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(gwStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GatewayConfig>;
        const merged = { ...DEFAULT_GW, ...parsed };
        setGw(merged);
        setGwDraft(merged);
      }
    } catch {
      /* ignore */
    }
  }, [gwStorageKey]);

  const saveGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (gwDraft.provider !== "platform_razorpay" && !gwDraft.keyId.trim()) {
      toast.error("Enter your gateway Public Key / App ID");
      return;
    }
    setGw(gwDraft);
    try {
      localStorage.setItem(gwStorageKey, JSON.stringify(gwDraft));
    } catch {
      /* ignore */
    }
    setIsGatewayOpen(false);
    toast.success("Payment gateway settings saved", {
      description: `Active: ${PROVIDERS.find((p) => p.id === gwDraft.provider)?.name ?? gwDraft.provider}`,
    });
  };

  // Form states
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [description, setDescription] = useState("");

  const paymentsQuery = useQuery({
    queryKey: ["payment-links", currentTenant?.id],
    queryFn: apiGetPaymentLinks,
    enabled: !!currentTenant?.id,
  });

  const customersQuery = useQuery({
    queryKey: ["customers", currentTenant?.id],
    queryFn: () => apiGetCustomers(100, 0),
    enabled: !!currentTenant?.id,
  });

  const createPaymentLinkMutation = useMutation({
    mutationFn: apiCreatePaymentLink,
    onSuccess: (link) => {
      toast.success("Payment link generated", {
        description: `Link: ${link.short_url}`,
      });
      queryClient.invalidateQueries({ queryKey: ["payment-links"] });
      setIsCreateOpen(false);
      setAmount("");
      setDescription("");
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to generate link", {
        description: getApiErrorMessage(err, "Please check the details and try again."),
      });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0 || !customerId || !description.trim()) {
      toast.error("Please enter a valid amount, customer, and description.");
      return;
    }

    createPaymentLinkMutation.mutate({
      customer_id: customerId,
      amount: parsedAmount,
      currency,
      description: description.trim(),
    });
  };

  const handleCopyLink = (url: string, id: string, label = "Checkout link copied") => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(label);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const paymentLinks = paymentsQuery.data || [];
  const customers = customersQuery.data || [];

  const totalLinks = paymentLinks.length;
  const paidLinks = paymentLinks.filter((p) => p.status === "paid");
  const volumeByCurrency = paidLinks.reduce<Record<string, number>>((acc, p) => {
    acc[p.currency] = (acc[p.currency] || 0) + p.amount_paise;
    return acc;
  }, {});

  const activeProvider = PROVIDERS.find((p) => p.id === gw.provider) ?? PROVIDERS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle
            title="Payments"
            count={`${totalLinks} links`}
            description="Configure your payment gateway and send checkout links effortlessly across Call, WhatsApp, and Email."
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Analyze our pending payment links and conversion rate. Suggest actions to accelerate customer settlements."
              )
            }
          >
            Ask AI
          </Button>
          <Button variant="outline" size="sm" onClick={() => paymentsQuery.refetch()}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
          {(hasPermission("payments.manage") || hasPermission("billing.manage")) && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setGwDraft(gw);
                  setIsGatewayOpen(true);
                }}
              >
                <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                Gateway settings
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  if (customers.length && !customerId) {
                    setCustomerId(customers[0].id);
                  }
                  setIsCreateOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Generate Link
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Gateway & Omnichannel Dispatch Panel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Own Payment Gateway Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                <CreditCard className="h-6 w-6" />
                <span className="absolute -bottom-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-emerald-500 ring-2 ring-card">
                  <CheckCircle2 className="h-3 w-3 text-white" />
                </span>
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-foreground">{activeProvider.name}</h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Active
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{activeProvider.subtitle}</p>
                {gw.keyId && (
                  <p className="mt-1.5 font-mono text-[11.5px] text-muted-foreground">
                    Key ID: <span className="text-foreground">{gw.keyId}</span>
                  </p>
                )}
              </div>
            </div>
            {(hasPermission("payments.manage") || hasPermission("billing.manage")) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setGwDraft(gw);
                  setIsGatewayOpen(true);
                }}
              >
                <Settings2 className="mr-1.5 h-3.5 w-3.5" /> Configure
              </Button>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Verified HTTPS checkout &amp; webhook callbacks
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs text-primary"
              onClick={() => {
                if (customers.length && !customerId) setCustomerId(customers[0].id);
                setIsCreateOpen(true);
              }}
            >
              Create link →
            </Button>
          </div>
        </div>

        {/* Connected Channels: Call, WhatsApp, Email */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Connected send channels
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Send any payment link with 1 click across your customer channels.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <Link
              href="/agents"
              className="group flex flex-col justify-between rounded-xl border border-border/80 bg-muted/30 p-3 transition hover:border-primary/40 hover:bg-primary/5"
            >
              <div className="flex items-center justify-between">
                <PhoneCall className="h-4 w-4 text-primary" />
                <span className={cn("h-2 w-2 rounded-full", gw.connectCall ? "bg-emerald-500" : "bg-muted-foreground/40")} />
              </div>
              <div className="mt-2.5">
                <p className="text-xs font-medium text-foreground">Voice Calls</p>
                <p className="text-[11px] text-muted-foreground">AI sends during call</p>
              </div>
            </Link>

            <Link
              href="/inbox?channel=whatsapp"
              className="group flex flex-col justify-between rounded-xl border border-border/80 bg-muted/30 p-3 transition hover:border-emerald-500/40 hover:bg-emerald-500/5"
            >
              <div className="flex items-center justify-between">
                <MessageSquare className="h-4 w-4 text-emerald-500" />
                <span className={cn("h-2 w-2 rounded-full", gw.connectWhatsApp ? "bg-emerald-500" : "bg-muted-foreground/40")} />
              </div>
              <div className="mt-2.5">
                <p className="text-xs font-medium text-foreground">WhatsApp</p>
                <p className="text-[11px] text-muted-foreground">1-click chat dispatch</p>
              </div>
            </Link>

            <Link
              href="/email"
              className="group flex flex-col justify-between rounded-xl border border-border/80 bg-muted/30 p-3 transition hover:border-sky-500/40 hover:bg-sky-500/5"
            >
              <div className="flex items-center justify-between">
                <Mail className="h-4 w-4 text-sky-500" />
                <span className={cn("h-2 w-2 rounded-full", gw.connectEmail ? "bg-emerald-500" : "bg-muted-foreground/40")} />
              </div>
              <div className="mt-2.5">
                <p className="text-xs font-medium text-foreground">Email</p>
                <p className="text-[11px] text-muted-foreground">Invoice &amp; pay button</p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Total Links Issued
          </span>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{totalLinks}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Settled Volume
          </span>
          {Object.keys(volumeByCurrency).length === 0 ? (
            <p className="mt-2 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatMoney(0)}
            </p>
          ) : (
            <p className="mt-2 space-x-2 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {Object.entries(volumeByCurrency).map(([curr, paise]) => (
                <span key={curr}>{formatMoney(paise, curr)}</span>
              ))}
            </p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Conversion Rate
          </span>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-primary">
            {totalLinks > 0 ? `${Math.round((paidLinks.length / totalLinks) * 100)}%` : "0%"}
          </p>
        </div>
      </div>

      {/* Payment Links Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
        {paymentsQuery.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Spinner className="h-5 w-5 animate-spin" />
            <span className="text-xs">Loading payment links…</span>
          </div>
        ) : paymentLinks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <CreditCard className="mb-3 h-10 w-10 stroke-1 opacity-50" />
            <p className="text-sm font-semibold text-foreground">No payment links created</p>
            <p className="mb-4 mt-1 max-w-sm text-xs text-muted-foreground">
              Generate payment links and send them to customers over Call, WhatsApp, or Email.
            </p>
            {(hasPermission("payments.manage") || hasPermission("billing.manage")) && (
              <Button size="sm" onClick={() => setIsCreateOpen(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Create First Link
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-medium">Description</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Customer</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Amount</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Status</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Checkout Link</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Send via</th>
                  <th className="px-4 py-3 text-[11px] font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {paymentLinks.map((link) => {
                  const cust = customers.find((c) => c.id === link.customer_id);
                  const amountFormatted = formatMoney(link.amount_paise, link.currency);
                  const waText = encodeURIComponent(
                    `Hi${cust?.name ? ` ${cust.name}` : ""}, please complete your payment of ${amountFormatted} for ${link.description}: ${link.short_url}`
                  );
                  const mailHref = cust?.email
                    ? `mailto:${encodeURIComponent(cust.email)}?subject=${encodeURIComponent(`Payment link: ${link.description}`)}&body=${waText}`
                    : `/email`;

                  return (
                    <tr key={link.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3.5 font-medium text-foreground">{link.description}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {cust ? (
                          <span className="font-medium text-foreground/90">{cust.name}</span>
                        ) : (
                          <span className="font-mono text-[11px]">{link.customer_id.slice(0, 8)}…</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold tabular-nums text-foreground">
                        {amountFormatted}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={link.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="max-w-[140px] truncate font-mono text-[11px] text-muted-foreground">
                            {link.short_url}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyLink(link.short_url, link.id)}
                            className="h-6 w-6 rounded p-0 text-muted-foreground hover:text-foreground"
                            aria-label="Copy checkout link"
                          >
                            {copiedId === link.id ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                          <a
                            href={link.short_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted-foreground hover:text-foreground"
                            aria-label="Open checkout link"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/inbox?channel=whatsapp`}
                            onClick={() => handleCopyLink(link.short_url, `${link.id}-wa`, "Link copied — paste in WhatsApp chat")}
                            title="Send on WhatsApp"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 text-[11px] font-medium text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-400"
                          >
                            <MessageSquare className="h-3 w-3" /> WA
                          </Link>
                          <a
                            href={mailHref}
                            title="Send via Email"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 text-[11px] font-medium text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-400"
                          >
                            <Mail className="h-3 w-3" /> Email
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(link.short_url, `${link.id}-call`, "Link copied for live call / SMS")}
                            title="Copy for Call / AI agent"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-muted/50 px-2 text-[11px] font-medium text-foreground transition hover:bg-muted"
                          >
                            <PhoneCall className="h-3 w-3" /> Call
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-muted-foreground">{formatDate(link.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Configure Own Payment Gateway Modal */}
      <Dialog open={isGatewayOpen} onOpenChange={setIsGatewayOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={saveGateway}>
            <DialogHeader>
              <DialogTitle>Payment gateway settings</DialogTitle>
              <DialogDescription className="text-xs">
                Use CallPlus&apos;s built-in Razorpay or connect your own gateway account for Call, WhatsApp, and Email links.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-xs">Provider</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PROVIDERS.map((p) => {
                    const active = gwDraft.provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setGwDraft((d) => ({ ...d, provider: p.id }))}
                        className={cn(
                          "rounded-xl border p-3 text-left transition",
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-card hover:bg-muted/40"
                        )}
                      >
                        <p className="text-xs font-semibold text-foreground">{p.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{p.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {gwDraft.provider !== "platform_razorpay" && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="gw-key" className="text-xs">Public Key / App ID</Label>
                    <Input
                      id="gw-key"
                      value={gwDraft.keyId}
                      onChange={(e) => setGwDraft((d) => ({ ...d, keyId: e.target.value }))}
                      placeholder={gwDraft.provider === "stripe" ? "pk_live_…" : "rzp_live_…"}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="gw-secret" className="text-xs">Webhook Secret (optional)</Label>
                    <Input
                      id="gw-secret"
                      type="password"
                      value={gwDraft.webhookSecret}
                      onChange={(e) => setGwDraft((d) => ({ ...d, webhookSecret: e.target.value }))}
                      placeholder="whsec_…"
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-xs">Allow sending payment links via</Label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      ["connectCall", "Voice Calls"],
                      ["connectWhatsApp", "WhatsApp"],
                      ["connectEmail", "Email"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setGwDraft((d) => ({ ...d, [key]: !d[key] }))}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 font-medium transition",
                        gwDraft[key]
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-border bg-muted/30 text-muted-foreground"
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsGatewayOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save gateway settings</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Payment Link Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Generate Payment Link</DialogTitle>
              <DialogDescription className="text-xs">
                Create an instant checkout URL to send over Call, WhatsApp, or Email.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Recipient Customer *</Label>
                {customers.length ? (
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="h-9 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    required
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || c.email || "No direct phone"})
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    placeholder="Enter Customer UUID"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Amount *</Label>
                <div className="flex gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "INR" | "USD")}
                    className="h-9 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder={currency === "USD" ? "e.g. 19.99" : "e.g. 499.00"}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1 font-mono text-xs"
                    required
                  />
                </div>
                {currency === "USD" && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400">
                    USD checkout requires your gateway account to be enabled for international payments.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Invoice / Item Description *</Label>
                <Input
                  placeholder="e.g. Expedited Consultation or Annual Renewal"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createPaymentLinkMutation.isPending}>
                {createPaymentLinkMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Generating…
                  </>
                ) : (
                  "Generate Checkout Link"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
