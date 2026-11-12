"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { Suspense, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiGetBillingSubscription,
  apiCancelBillingSubscription,
  apiAdminListPlans,
  apiAdminCreatePlan,
  apiAdminUpdatePlan,
} from "@/lib/api/endpoints";
import { useEntitlements } from "@/components/billing/plan-usage";
import { InvoiceList } from "@/components/billing/invoice-list";
import { SupportCard } from "@/components/billing/support-card";
import { PayPalReturn } from "@/components/billing/paypal-return";
import { PacksPanel } from "@/components/billing/packs-panel";
import { WalletPanel } from "@/components/billing/wallet-panel";
import { useAuthStore } from "@/lib/stores/auth-store";
import { formatDate, formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, ShieldCheck, Plus, Pencil } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import type { PlanAdmin } from "@/lib/types/api";

export default function BillingPage() {
  const queryClient = useQueryClient();
  const { currentTenant, currentUser, hasPermission } = useAuthStore();
  const isPlatformAdmin = !!currentUser?.is_platform_admin;

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanAdmin | null>(null);
  const [planForm, setPlanForm] = useState({
    code: "",
    name: "",
    price: "",
    currency: "INR" as "INR" | "USD",
    billing_interval: "month" as "month" | "year",
    provider_plan_id: "",
    is_active: true,
  });

  const [tab, setTab] = useState("pricing");
  const entitlements = useEntitlements();

  const subscriptionQuery = useQuery({
    queryKey: ["billing-subscription", currentTenant?.id],
    queryFn: apiGetBillingSubscription,
    enabled: !!currentTenant?.id,
  });

  const cancelMutation = useMutation({
    mutationFn: () => apiCancelBillingSubscription(true),
    onSuccess: () => {
      toast.success("Subscription set to cancel at period end");
      queryClient.invalidateQueries({ queryKey: ["billing-subscription"] });
      setIsCancelModalOpen(false);
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Cancellation failed", {
        description: getApiErrorMessage(err, "Something went wrong. Please try again."),
      });
    },
  });

  const adminPlansQuery = useQuery({
    queryKey: ["admin-plans"],
    queryFn: apiAdminListPlans,
    enabled: isPlatformAdmin,
  });

  const resetPlanForm = () => {
    setEditingPlan(null);
    setPlanForm({
      code: "",
      name: "",
      price: "",
      currency: "INR",
      billing_interval: "month",
      provider_plan_id: "",
      is_active: true,
    });
  };

  const createPlanMutation = useMutation({
    mutationFn: apiAdminCreatePlan,
    onSuccess: () => {
      toast.success("Plan created");
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      queryClient.invalidateQueries({ queryKey: ["billing-plans"] });
      setIsPlanModalOpen(false);
      resetPlanForm();
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to create plan", {
        description: getApiErrorMessage(err, "Please check the fields."),
      });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof apiAdminUpdatePlan>[1] }) =>
      apiAdminUpdatePlan(id, data),
    onSuccess: () => {
      toast.success("Plan updated");
      queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      queryClient.invalidateQueries({ queryKey: ["billing-plans"] });
      setIsPlanModalOpen(false);
      resetPlanForm();
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to update plan", {
        description: getApiErrorMessage(err, "Please check the fields."),
      });
    },
  });

  const openCreatePlanModal = () => {
    resetPlanForm();
    setIsPlanModalOpen(true);
  };

  const openEditPlanModal = (plan: PlanAdmin) => {
    setEditingPlan(plan);
    setPlanForm({
      code: plan.code,
      name: plan.name,
      price: (plan.price_paise / 100).toString(),
      currency: (plan.currency as "INR" | "USD") || "INR",
      billing_interval: plan.billing_interval,
      provider_plan_id: plan.provider_plan_id || "",
      is_active: plan.is_active,
    });
    setIsPlanModalOpen(true);
  };

  const handlePlanFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(planForm.price);
    if (isNaN(price) || price <= 0 || !planForm.name.trim()) {
      toast.error("Please enter a valid name and price.");
      return;
    }

    if (editingPlan) {
      updatePlanMutation.mutate({
        id: editingPlan.id,
        data: {
          name: planForm.name.trim(),
          price_paise: Math.round(price * 100),
          currency: planForm.currency,
          billing_interval: planForm.billing_interval,
          provider_plan_id: planForm.provider_plan_id.trim() || null,
          is_active: planForm.is_active,
        },
      });
    } else {
      if (!planForm.code.trim()) {
        toast.error("Please enter a plan code.");
        return;
      }
      createPlanMutation.mutate({
        code: planForm.code.trim(),
        name: planForm.name.trim(),
        price_paise: Math.round(price * 100),
        currency: planForm.currency,
        billing_interval: planForm.billing_interval,
        provider_plan_id: planForm.provider_plan_id.trim() || null,
      });
    }
  };

  const subscription = subscriptionQuery.data;
  const adminPlans = adminPlansQuery.data || [];
  const canManage = hasPermission("billing.manage");
  // Workspaces still on a monthly plan or pay-as-you-go cannot buy packs; they keep the wallet and plan controls.
  const tier = entitlements.data?.tier;
  const onClassicBilling = canManage && !!tier && tier !== "free" && tier !== "packs";

  return (
    <div>
      <Suspense fallback={null}>
        <PayPalReturn />
      </Suspense>
      <PageHeader
        title="Billing"
        description="Choose your packs, pay securely, and keep every GST invoice in one place."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <Tabs value={tab} onValueChange={setTab} className="min-w-0">
        <TabsList>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          {isPlatformAdmin ? <TabsTrigger value="catalog">Plan catalog</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="pricing" className="mt-5 space-y-6">
          <PacksPanel />

          {onClassicBilling ? (
            <section className="space-y-4" aria-labelledby="classic-billing-heading">
              <div>
                <h2 id="classic-billing-heading" className="text-[15px] font-semibold tracking-[-0.01em]">Your current billing</h2>
                <p className="text-[13px] text-muted-foreground">
                  You are on {entitlements.data?.name ?? "a plan"}. Packs start once you are on the Free plan.
                </p>
              </div>
              {subscription ? (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
                  <p className="text-sm text-stone-900">
                    <span className="font-semibold">{entitlements.data?.name || "Paid plan"}</span>
                    <span className="text-stone-500"> · {subscription.cancel_at_period_end ? "ends" : "renews"} {formatDate(subscription.current_period_end)}</span>
                  </p>
                  {subscription.status === "active" && !subscription.cancel_at_period_end ? (
                    <Button variant="ghost" size="sm" onClick={() => setIsCancelModalOpen(true)} className="text-red-600 hover:bg-red-50 hover:text-red-700">
                      Cancel plan
                    </Button>
                  ) : null}
                </section>
              ) : null}
              {subscription?.cancel_at_period_end ? (
                <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  Your plan ends on {formatDate(subscription.current_period_end)}.
                </p>
              ) : null}
              <WalletPanel />
            </section>
          ) : null}
        </TabsContent>

        <TabsContent value="invoices" className="mt-5">
          <InvoiceList />
        </TabsContent>

        {isPlatformAdmin ? (
          <TabsContent value="catalog" className="mt-5">
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="border-b border-border p-4 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Plans you sell (platform admin)
                </h3>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                Shown to every client. Each plan needs a Razorpay Plan ID before clients can subscribe.
              </p>
            </div>
            <Button
              size="sm"
              onClick={openCreatePlanModal}
              className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Plan
            </Button>
          </div>
          <div>
            {adminPlansQuery.isLoading ? (
              <div className="flex items-center justify-center py-12 text-stone-500 gap-2">
                <Spinner className="h-5 w-5 animate-spin text-stone-600" />
                <span className="text-xs">Loading plan catalog...</span>
              </div>
            ) : adminPlans.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-xs text-stone-400">
                No plans in the catalog yet. Create one to start selling subscriptions.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-stone-50/70 text-stone-500">
                    <tr>
                      <th className="px-4 py-3 font-medium text-[11px] ">Code</th>
                      <th className="px-4 py-3 font-medium text-[11px] ">Name</th>
                      <th className="px-4 py-3 font-medium text-[11px] ">Price</th>
                      <th className="px-4 py-3 font-medium text-[11px] ">Interval</th>
                      <th className="px-4 py-3 font-medium text-[11px] ">Razorpay Plan</th>
                      <th className="px-4 py-3 font-medium text-[11px] ">Status</th>
                      <th className="px-4 py-3 font-medium text-[11px] "></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200/60">
                    {adminPlans.map((plan) => (
                      <tr key={plan.id} className="hover:bg-stone-50/80 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-stone-500">{plan.code}</td>
                        <td className="px-4 py-3.5 font-medium text-stone-900">{plan.name}</td>
                        <td className="px-4 py-3.5 font-mono text-stone-900">
                          {formatMoney(plan.price_paise, plan.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-stone-600">
                          {plan.billing_interval}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px]">
                          {plan.provider_plan_id ? (
                            <span className="text-stone-500">{plan.provider_plan_id}</span>
                          ) : (
                            <span className="text-amber-600">Not connected</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                              plan.is_active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 "
                                : "bg-stone-100 text-stone-500 border-stone-200 "
                            }`}
                          >
                            {plan.is_active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditPlanModal(plan)}
                            className="h-7 w-7 p-0 text-stone-400 hover:text-stone-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
          </TabsContent>
        ) : null}
      </Tabs>

      <div className="xl:sticky xl:top-4">
        <SupportCard />
      </div>
      </div>

      {/* Create/Edit Plan Modal (platform admin) */}
      <Dialog
        open={isPlanModalOpen}
        onOpenChange={(open) => {
          setIsPlanModalOpen(open);
          if (!open) resetPlanForm();
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handlePlanFormSubmit}>
            <DialogHeader>
              <DialogTitle>{editingPlan ? "Edit Plan" : "New Plan"}</DialogTitle>
              <DialogDescription className="text-stone-500 text-xs">
                {editingPlan
                  ? "Update this plan. Changes apply to every client who sees this plan."
                  : "Add a plan to the shared catalog. Create the matching Plan on Razorpay first to get its ID."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {!editingPlan && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Plan Code *</Label>
                  <Input
                    placeholder="e.g. growth_usd"
                    value={planForm.code}
                    onChange={(e) => setPlanForm((f) => ({ ...f, code: e.target.value }))}
                    className="font-mono text-xs"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Name *</Label>
                <Input
                  placeholder="e.g. Growth Tier"
                  value={planForm.name}
                  onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Price *</Label>
                <div className="flex gap-2">
                  <select
                    value={planForm.currency}
                    onChange={(e) =>
                      setPlanForm((f) => ({ ...f, currency: e.target.value as "INR" | "USD" }))
                    }
                    className="h-9 rounded-md border border-stone-200 bg-card px-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 199.00"
                    value={planForm.price}
                    onChange={(e) => setPlanForm((f) => ({ ...f, price: e.target.value }))}
                    className="font-mono text-xs flex-1"
                    required
                  />
                  <select
                    value={planForm.billing_interval}
                    onChange={(e) =>
                      setPlanForm((f) => ({
                        ...f,
                        billing_interval: e.target.value as "month" | "year",
                      }))
                    }
                    className="h-9 rounded-md border border-stone-200 bg-card px-2 text-xs text-stone-900 focus:border-stone-400 focus:outline-none"
                  >
                    <option value="month">/month</option>
                    <option value="year">/year</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-stone-700">Razorpay Plan ID</Label>
                <Input
                  placeholder="plan_xxxxxxxxxxxxxx"
                  value={planForm.provider_plan_id}
                  onChange={(e) => setPlanForm((f) => ({ ...f, provider_plan_id: e.target.value }))}
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-stone-500">
                  Create this Plan in the Razorpay dashboard (Products → Plans) first, in the same
                  currency and amount. Leave blank to save as a draft — clients can see it but
                  subscribing will fail until this is set.
                </p>
              </div>

              {editingPlan && (
                <label className="flex items-center gap-2 text-xs text-stone-700">
                  <input
                    type="checkbox"
                    checked={planForm.is_active}
                    onChange={(e) => setPlanForm((f) => ({ ...f, is_active: e.target.checked }))}
                    className="rounded border-stone-300"
                  />
                  Active (visible to clients)
                </label>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPlanModalOpen(false)}
                className="border-stone-200 text-xs text-stone-700"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createPlanMutation.isPending || updatePlanMutation.isPending}
                className="bg-primary hover:bg-primary/85 text-white text-xs font-medium"
              >
                {createPlanMutation.isPending || updatePlanMutation.isPending ? (
                  <>
                    <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : editingPlan ? (
                  "Save Changes"
                ) : (
                  "Create Plan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Modal */}
      <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Cancel your subscription?
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-500">
              Your plan stays active until the end of the period you have paid for. Your agents and numbers keep working until then, and you can subscribe again any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsCancelModalOpen(false)}
              className="border-stone-200 text-xs text-stone-700"
            >
              Keep Subscription
            </Button>
            <Button
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="bg-red-600 hover:bg-red-500 text-white text-xs font-medium"
            >
              {cancelMutation.isPending ? "Canceling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
