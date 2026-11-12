"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetPaymentLinks,
  apiCreatePaymentLink,
  apiGetCustomers,
} from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate, formatMoney } from "@/lib/utils";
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
import { CreditCard, Plus, RefreshCw, Copy, Check, ExternalLink, CheckCircle2, ArrowRight } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, hasPermission } = useAuthStore();
  const openAssistantDrawer = useAssistantDrawerStore((state) => state.openDrawer);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Checkout link copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const paymentLinks = paymentsQuery.data || [];
  const customers = customersQuery.data || [];

  const totalLinks = paymentLinks.length;
  const paidLinks = paymentLinks.filter((p) => p.status === "paid");
  // Settled volume is summed per currency — INR paise and USD cents can't be
  // added together into one meaningful number.
  const volumeByCurrency = paidLinks.reduce<Record<string, number>>((acc, p) => {
    acc[p.currency] = (acc[p.currency] || 0) + p.amount_paise;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Payments" count={`${totalLinks} links`} description="Payment links your agents send, and what has been paid." />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Analyze our pending payment links and conversion rate. Suggest actions to accelerate customer settlements."
              )
            }
          >Ask AI</Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => paymentsQuery.refetch()}
            className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs transition-colors"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5 text-stone-500" />
            Refresh
          </Button>
          {(hasPermission("payments.manage") || hasPermission("billing.manage")) && (
            <Button
              size="sm"
              onClick={() => {
                if (customers.length && !customerId) {
                  setCustomerId(customers[0].id);
                }
                setIsCreateOpen(true);
              }}
              className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Generate Link
            </Button>
          )}
        </div>
      </div>

      {/* Razorpay Provider Status Card */}
      <div className="rounded-lg border border-border bg-card p-8 text-center flex flex-col items-center justify-center relative overflow-hidden">
        <div className="relative mb-5 flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200/60 flex items-center justify-center">
            <CreditCard className="h-8 w-8 text-blue-600" strokeWidth={1.75} />
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
            <CheckCircle2 className="h-3.5 w-3.5 text-white" />
          </span>
        </div>
        <h2 className="text-lg font-bold text-stone-900">
          Razorpay is your payment provider
        </h2>
        <p className="mt-1 text-xs text-stone-500 max-w-md">
          Payment links, checkouts, and subscription billing are processed through Razorpay.
          Keys are configured once at the platform level — no per-tenant OAuth connection needed.
        </p>
        <div className="mt-5 flex items-center gap-3">
          <Button
            size="sm"
            onClick={() => {
              if (customers.length && !customerId) {
                setCustomerId(customers[0].id);
              }
              setIsCreateOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 shadow-sm"
          >
            Generate Razorpay Link
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              openAssistantDrawer("Explain how our Razorpay payment link and subscription billing integration works.")
            }
            className="text-xs border-stone-200 text-stone-700"
          >
            Learn more
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="border border-border bg-card rounded-lg p-4 hover:border-stone-300 transition-all">
          <span className="text-[11px] text-stone-400 font-medium">
            Total Links Issued
          </span>
          <p className="mt-2 text-2xl font-bold text-stone-900">{totalLinks}</p>
        </div>
        <div className="border border-border bg-card rounded-lg p-4 hover:border-stone-300 transition-all">
          <span className="text-[11px] text-stone-400 font-medium">
            Settled Volume
          </span>
          {Object.keys(volumeByCurrency).length === 0 ? (
            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatMoney(0)}
            </p>
          ) : (
            <p className="mt-2 text-2xl font-bold text-emerald-600 space-x-2">
              {Object.entries(volumeByCurrency).map(([curr, paise]) => (
                <span key={curr}>{formatMoney(paise, curr)}</span>
              ))}
            </p>
          )}
        </div>
        <div className="border border-border bg-card rounded-lg p-4 hover:border-stone-300 transition-all">
          <span className="text-[11px] text-stone-400 font-medium">
            Conversion Rate
          </span>
          <p className="mt-2 text-2xl font-bold text-blue-600">
            {totalLinks > 0 ? `${Math.round((paidLinks.length / totalLinks) * 100)}%` : "0%"}
          </p>
        </div>
      </div>

      {/* Payment Links Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {paymentsQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
            <Spinner className="h-5 w-5 animate-spin text-stone-600" />
            <span className="text-xs">Loading payment links...</span>
          </div>
        ) : paymentLinks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
            <CreditCard className="h-10 w-10 stroke-1 text-stone-300 mb-3" />
            <p className="text-sm font-semibold text-stone-800">No payment links created</p>
            <p className="text-xs text-stone-400 max-w-sm mt-1 mb-4">
              Generate frictionless payment links for callers to complete purchases or settlements.
            </p>
            {(hasPermission("payments.manage") || hasPermission("billing.manage")) && (
              <Button
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Create First Link
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium text-[11px] ">Description</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Customer</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Amount</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Status</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Checkout Link</th>
                  <th className="px-4 py-3 font-medium text-[11px] ">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {paymentLinks.map((link) => {
                  const cust = customers.find((c) => c.id === link.customer_id);

                  return (
                    <tr key={link.id} className="hover:bg-stone-50/80 transition-colors">
                      <td className="px-4 py-3.5 font-medium text-stone-900">
                        {link.description}
                      </td>
                      <td className="px-4 py-3.5 text-stone-600">
                        {cust ? (
                          <span className="font-medium">{cust.name}</span>
                        ) : (
                          <span className="font-mono text-stone-400 text-[11px]">
                            {link.customer_id.slice(0, 8)}...
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-stone-900 font-mono">
                        {formatMoney(link.amount_paise, link.currency)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={link.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-stone-500 truncate max-w-[150px]">
                            {link.short_url}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyLink(link.short_url, link.id)}
                            className="h-6 w-6 p-0 text-stone-400 hover:text-stone-900 rounded"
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
                            className="text-stone-400 hover:text-stone-900"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 text-[11px]">
                        {formatDate(link.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Payment Link Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>
                Generate Payment Link
              </DialogTitle>
              <DialogDescription className="text-stone-500 text-xs">
                Create an instant Razorpay checkout URL for a customer.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Recipient Customer *</Label>
                {customers.length ? (
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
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
                <Label className="text-xs text-stone-700">Amount *</Label>
                <div className="flex gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "INR" | "USD")}
                    className="h-9 rounded-md border border-stone-200 bg-card px-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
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
                    className="font-mono text-xs flex-1"
                    required
                  />
                </div>
                {currency === "USD" && (
                  <p className="text-[11px] text-amber-600">
                    USD checkout requires your Razorpay account to be enabled for international payments.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Invoice / Item Description *</Label>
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
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="border-stone-200 text-xs text-stone-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPaymentLinkMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                {createPaymentLinkMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Generating...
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
