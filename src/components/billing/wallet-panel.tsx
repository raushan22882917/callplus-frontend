"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangle,
  Check,
  CreditCard,
  FileText,
  IndianRupee,
  Pencil,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import {
  apiCreateTopup,
  apiGetTopupInvoice,
  apiGetWallet,
  apiGetWalletUsage,
  apiListWalletTopups,
  apiListWalletTransactions,
  apiSaveBillingProfile,
  apiVerifyTopup,
  gstOn,
  rateFor,
  type PriceRow,
  type WalletSummary,
} from "@/lib/api/wallet"
import { apiGetCostStatus } from "@/lib/api/cost-controls"
import { getApiErrorMessage } from "@/lib/api/client"
import { openOrderCheckout } from "@/lib/razorpay"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn, formatDate, formatMoney } from "@/lib/utils"
import { PaymentChoice } from "@/components/billing/payment-choice"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { TIERS } from "@/components/landing/pricing"

const QUICK = [200, 500, 1000, 2000, 5000]
const perMin = (paise: number) => `₹${Number((paise / 100).toFixed(2))}`
const creditsOf = (paise: number) => Number((paise / 100).toFixed(2)).toLocaleString("en-IN")

function CreditEstimate({ rows, balancePaise }: { rows: PriceRow[]; balancePaise: number }) {
  const [id, setId] = useState(rows[0]?.id ?? "")
  const [qty, setQty] = useState(10)
  const row = rows.find((item) => item.id === id) ?? rows[0]
  const safeQty = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0
  const cost = row ? row.paise * safeQty : 0
  const left = balancePaise - cost
  if (!row) return null
  return (
    <div className="mt-4 rounded-xl border border-border/70 bg-muted/25 p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="credit-what" className="text-xs">What to estimate</Label>
          <select
            id="credit-what"
            value={row.id}
            onChange={(e) => setId(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
          >
            {rows.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} · {creditsOf(item.paise)} credits / {item.unit}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="credit-qty" className="text-xs">{row.unit === "minute" ? "Minutes" : "Messages"}</Label>
          <Input
            id="credit-qty"
            type="number"
            inputMode="numeric"
            min={1}
            value={qty || ""}
            onChange={(e) => setQty(parseInt(e.target.value, 10) || 0)}
            className="h-9"
          />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground sm:pb-2" data-testid="credit-estimate">
          {safeQty} {row.unit}
          {safeQty === 1 ? "" : "s"} use <span className="font-medium text-foreground">{creditsOf(cost)} credits</span>{" "}
          ({formatMoney(cost)}).{" "}
          {left >= 0
            ? `${creditsOf(left)} credits would remain.`
            : `That is ${creditsOf(-left)} credits more than your balance.`}
        </p>
      </div>
    </div>
  )
}

function BillingProfileForm({
  summary,
  onSaved,
  name,
  onNameChange,
  onCancel,
}: {
  summary: WalletSummary
  onSaved: () => void
  name: string
  onNameChange: (value: string) => void
  onCancel?: () => void
}) {
  const [gstin, setGstin] = useState(summary.billing_profile.gstin ?? "")
  const save = useMutation({
    mutationFn: () => apiSaveBillingProfile({ billing_name: name.trim(), gstin: gstin.trim() || null }),
    onSuccess: () => {
      toast.success("Billing details saved")
      onSaved()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault()
        if (name.trim().length >= 2) save.mutate()
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="wb-name" className="text-xs">Name on the invoice</Label>
        <Input id="wb-name" value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="Your company" className="h-9" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wb-gstin" className="text-xs">GSTIN (optional)</Label>
        <Input
          id="wb-gstin"
          value={gstin}
          onChange={(e) => setGstin(e.target.value.toUpperCase())}
          maxLength={15}
          placeholder="27AAPFU0939F1ZV"
          className="h-9 font-mono"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" className="h-9" disabled={name.trim().length < 2 || save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" className="h-9" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}

export function WalletPanel() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const tenantName = useAuthStore((s) => s.currentTenant?.name ?? "")
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet, enabled: canManage })
  const walletUsage = useQuery({ queryKey: ["wallet-usage"], queryFn: apiGetWalletUsage, enabled: canManage, retry: false })
  const costStatus = useQuery({ queryKey: ["cost-status"], queryFn: apiGetCostStatus, enabled: canManage, retry: false })
  const txs = useQuery({ queryKey: ["wallet-transactions"], queryFn: () => apiListWalletTransactions(), enabled: canManage })
  const topups = useQuery({ queryKey: ["wallet-topups"], queryFn: apiListWalletTopups, enabled: canManage })

  const [amount, setAmount] = useState(1000)
  const [invoiceName, setInvoiceName] = useState<string | null>(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const [plansOpen, setPlansOpen] = useState(false)

  const savedName = wallet.data?.billing_profile.billing_name ?? ""
  const nameShown = invoiceName ?? savedName
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["wallet"] })
    qc.invalidateQueries({ queryKey: ["wallet-transactions"] })
    qc.invalidateQueries({ queryKey: ["wallet-topups"] })
    qc.invalidateQueries({ queryKey: ["billing-entitlements"] })
  }

  const ensureName = async () => {
    if (wallet.data?.billing_profile.billing_name) return
    const next = nameShown.trim()
    if (next.length < 2) throw new Error("Add the name for the invoice, then pay.")
    await apiSaveBillingProfile({ billing_name: next })
  }

  const handlePayClick = () => {
    if (!valid) {
      toast.error(`Minimum top-up is ${formatMoney(minTopupPaise).replace(".00", "")}`)
      document.getElementById("wallet-amount")?.focus()
      return
    }
    if (!nameReady) {
      setEditingProfile(true)
      toast.error("Enter the Name on the invoice first, then click Pay.")
      requestAnimationFrame(() => document.getElementById("wb-name")?.focus())
      return
    }
    topUp.mutate()
  }

  const topUp = useMutation({
    mutationFn: async () => {
      await ensureName()
      const order = await apiCreateTopup(amount)
      const keyId = order.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || ""
      if (!keyId) throw new Error("Razorpay Key ID is missing.")
      const paid = await openOrderCheckout({
        keyId,
        orderId: order.order_id,
        amountPaise: order.amount_paise,
        name: "CallPlus Wallet Top-up",
        description: `${formatMoney(order.credit_paise)} credit`,
        prefill: { name: nameShown.trim() || tenantName },
      })
      if (!paid) return null
      return apiVerifyTopup(order.topup_id, paid.paymentId, paid.signature)
    },
    onSuccess: (result) => {
      if (result) toast.success("Wallet topped up", { description: `Balance ${formatMoney(result.balance_paise)}` })
      refresh()
    },
    onError: (e) => toast.error("Top-up failed", { description: getApiErrorMessage(e) }),
  })

  const openInvoice = async (id: string) => {
    try {
      const html = await apiGetTopupInvoice(id)
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }))
      window.open(url, "_blank", "noopener")
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      toast.error(getApiErrorMessage(e))
    }
  }

  if (!canManage) return null
  if (wallet.isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />
  if (wallet.isError || !wallet.data) {
    return <p className="text-sm text-destructive">{getApiErrorMessage(wallet.error)}</p>
  }

  const w = wallet.data
  const minTopupPaise = Math.max(20000, w.min_topup_paise || 20000)
  const valid = amount * 100 >= minTopupPaise && amount * 100 <= w.max_topup_paise
  const tier = rateFor(w.rate_table, valid ? amount : minTopupPaise / 100)
  const gst = valid ? gstOn(amount, w.gst_percent) : 0
  const payable = valid ? amount * 100 + gst : 0
  const nameReady = nameShown.trim().length >= 2

  // Real usage progress for left card (budget % or channel split)
  const monthSpendPaise = walletUsage.data?.total_paise ?? Math.round((costStatus.data?.spend ?? 0) * 100)
  const budgetCapInr = costStatus.data?.budget ?? null
  const budgetPct = costStatus.data?.percent_used != null
    ? Math.min(100, Math.round(costStatus.data.percent_used))
    : budgetCapInr && budgetCapInr > 0
      ? Math.min(100, Math.round(((costStatus.data?.spend ?? 0) / budgetCapInr) * 100))
      : 0
  const callUnits = walletUsage.data?.services
    .filter((s) => s.unit === "minute")
    .reduce((acc, s) => acc + s.paise * s.units, 0) ?? 0
  const msgUnits = walletUsage.data?.services
    .filter((s) => s.unit === "message")
    .reduce((acc, s) => acc + s.paise * s.units, 0) ?? 0
  const totalSplit = callUnits + msgUnits
  const callPct = totalSplit > 0 ? Math.round((callUnits / totalSplit) * 100) : 0
  const msgPct = totalSplit > 0 ? 100 - callPct : 0

  return (
    <div className="space-y-6">
      {/* Top 2-Card Summary Row (Grok-style clean cards) */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Left Card: Plan & Usage Progress */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Pay as you go</span>
                <span>·</span>
                <span>{perMin(w.inbound_rate_paise)}/min inbound</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="h-7 rounded-full px-3.5 text-xs font-medium"
                onClick={() => setPlansOpen(true)}
              >
                View plans
              </Button>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-3">
              <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {budgetCapInr ? `${budgetPct}% used` : `~${w.minutes_left_inbound.toLocaleString("en-IN")} min left`}
              </p>
              <span className="text-xs text-muted-foreground">
                {budgetCapInr ? `of ₹${budgetCapInr.toLocaleString("en-IN")} limit` : "Inbound talk time"}
              </span>
            </div>

            {/* Dual-color progress bar */}
            <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-[#3b8bff] transition-all"
                style={{ width: `${budgetCapInr ? Math.round((budgetPct * (callPct || 100)) / 100) : callPct || 65}%` }}
              />
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${budgetCapInr ? Math.round((budgetPct * msgPct) / 100) : msgPct}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#3b8bff]" />
                  Calls {callPct}%
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Messages {msgPct}%
                </span>
              </div>
              <Link href="/billing/usage" className="hover:text-foreground hover:underline">
                View usage →
              </Link>
            </div>
          </div>
        </div>

        {/* Right Card: Additional Usage & Wallet Balance */}
        <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Wallet &amp; additional usage</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="h-7 rounded-full px-3 text-xs" asChild>
                  <Link href="/settings/costs">Monthly limit</Link>
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById("buy-credits")?.scrollIntoView({ behavior: "smooth" })
                    setTimeout(() => document.getElementById("wallet-amount")?.focus(), 250)
                  }}
                  className="inline-flex h-7 items-center rounded-full bg-foreground px-3.5 text-xs font-medium text-background transition hover:opacity-90"
                >
                  Buy credits
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {formatMoney(monthSpendPaise)}
                </span>
                <span className="ml-1.5 text-xs text-muted-foreground">used this month</span>
              </div>
              <Link href="/settings/costs" className="text-xs text-muted-foreground hover:text-foreground">
                Resets 1st · Set monthly limit
              </Link>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3 text-sm">
            <span className="text-xs text-muted-foreground">Credit balance</span>
            <span className="font-semibold tabular-nums text-foreground" data-testid="wallet-balance">
              {formatMoney(w.balance_paise)}
            </span>
          </div>
        </div>
      </div>

      {w.low && w.can_topup && (
        <p role="alert" className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {w.balance_paise <= 0
            ? "Balance is used up, so calls and messages are paused until you top up."
            : "Balance is low. Top up below so calls keep going."}
        </p>
      )}

      {/* Buy Credits & Razorpay Top-up Card */}
      {w.can_topup ? (
        <section
          id="buy-credits"
          aria-labelledby="buy-credits-h"
          className="scroll-mt-20 rounded-2xl border border-border bg-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Wallet className="h-4 w-4" />
              </span>
              <div>
                <h2 id="buy-credits-h" className="text-sm font-semibold text-foreground">Buy credits (Top up wallet)</h2>
                <p className="text-xs text-muted-foreground">Minimum top-up ₹{Math.round(minTopupPaise / 100)}. Instant credit via Razorpay.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Razorpay Secured
            </span>
          </div>

          <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Choose amount</Label>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Top-up amount">
                  {QUICK.map((q) => {
                    const active = amount === q
                    return (
                      <Button
                        key={q}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        aria-pressed={active}
                        onClick={() => setAmount(q)}
                        className="rounded-full px-4 tabular-nums"
                      >
                        {formatMoney(q * 100).replace(".00", "")}
                      </Button>
                    )
                  })}
                </div>
              </div>

              <div className="max-w-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="wallet-amount" className="text-xs">Or enter custom amount (₹)</Label>
                  <span className="text-[11px] text-muted-foreground">Min ₹{Math.round(minTopupPaise / 100)}</span>
                </div>
                <div className="relative">
                  <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="wallet-amount"
                    type="number"
                    inputMode="numeric"
                    min={minTopupPaise / 100}
                    max={w.max_topup_paise / 100}
                    value={amount || ""}
                    onChange={(e) => setAmount(parseInt(e.target.value, 10) || 0)}
                    className="pl-8 tabular-nums"
                  />
                </div>
              </div>

              {(!savedName || editingProfile) && (
                <div className="rounded-xl border border-border/80 bg-muted/25 p-4 space-y-2.5">
                  <h3 className="text-xs font-medium text-foreground">GST invoice details (required before payment)</h3>
                  <BillingProfileForm
                    key={w.billing_profile.billing_name ?? "new"}
                    summary={w}
                    name={nameShown}
                    onNameChange={setInvoiceName}
                    onSaved={() => {
                      setEditingProfile(false)
                      refresh()
                    }}
                    onCancel={savedName ? () => setEditingProfile(false) : undefined}
                  />
                </div>
              )}
            </div>

            {/* Order Summary + Pay using Razorpay Button */}
            <div className="rounded-xl border border-border bg-muted/25 p-5" data-testid="wallet-preview">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Order details</p>
                {valid && tier ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    <Sparkles className="h-3 w-3" /> {perMin(tier.inbound_paise)}/min
                  </span>
                ) : null}
              </div>

              {valid && tier ? (
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Top-up credit</dt>
                    <dd className="font-medium tabular-nums text-foreground">{formatMoney(amount * 100)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Credits added</dt>
                    <dd className="tabular-nums text-foreground">{creditsOf(amount * 100)} credits</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Call rates</dt>
                    <dd className="text-xs tabular-nums text-foreground">
                      {perMin(tier.inbound_paise)} in · {perMin(tier.outbound_paise)} out
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">GST ({w.gst_percent}%)</dt>
                    <dd className="tabular-nums text-foreground">{formatMoney(gst)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3 text-base font-semibold">
                    <dt>Total payable</dt>
                    <dd className="tabular-nums text-foreground">{formatMoney(payable)}</dd>
                  </div>
                </dl>
              ) : (
                <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  Enter an amount from {formatMoney(minTopupPaise).replace(".00", "")} to {formatMoney(w.max_topup_paise).replace(".00", "")}.
                </p>
              )}

              <div id="wallet-pay" className="mt-4">
                <PaymentChoice
                  disabled={!valid}
                  pending={topUp.isPending}
                  onPay={handlePayClick}
                  label={
                    valid
                      ? `Pay ${formatMoney(payable)} using Razorpay`
                      : `Minimum ${formatMoney(minTopupPaise).replace(".00", "")} to pay`
                  }
                />
                {valid && !nameReady && (
                  <p className="mt-2 text-center text-[11.5px] text-amber-600 dark:text-amber-400">
                    Add your Name on the invoice on the left to continue.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">{w.cannot_topup_reason}</p>
      )}

      {/* Payment details section (Screenshot 3 style) */}
      <section className="space-y-3" aria-labelledby="payment-details-h">
        <div className="flex items-center justify-between gap-2">
          <h2 id="payment-details-h" className="text-sm font-semibold text-foreground">Payment details</h2>
          <Button variant="outline" size="sm" className="h-7 rounded-full px-3 text-xs" asChild>
            <Link href="/payments">Configure gateway</Link>
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-muted/40 text-primary">
              <CreditCard className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">Razorpay Checkout · UPI, Cards, Netbanking</p>
              <p className="text-xs text-muted-foreground">
                Instant INR settlement via UPI, Cards &amp; Netbanking with automatic GST tax invoice
              </p>
            </div>
          </div>
          <span className="rounded-md border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            Default
          </span>
        </div>
      </section>

      {/* Billing information key-value table (Screenshot 3 style) */}
      <section className="space-y-3" aria-labelledby="billing-info-h">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="billing-info-h" className="text-sm font-semibold text-foreground">Billing information</h2>
            <p className="text-xs text-muted-foreground">Details printed on every GST tax invoice.</p>
          </div>
          {savedName && !editingProfile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 rounded-full px-3 text-xs"
              onClick={() => setEditingProfile(true)}
            >
              <Pencil className="mr-1 h-3 w-3" /> Edit
            </Button>
          )}
        </div>
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <dl className="divide-y divide-border/70 text-sm">
            <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-4 px-5 py-3.5">
              <dt className="text-xs text-muted-foreground">Name</dt>
              <dd className="text-xs font-medium text-foreground">{savedName || "Not set yet"}</dd>
            </div>
            <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-4 px-5 py-3.5">
              <dt className="text-xs text-muted-foreground">GSTIN</dt>
              <dd className="font-mono text-xs text-foreground">{w.billing_profile.gstin || "—"}</dd>
            </div>
            <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-4 px-5 py-3.5">
              <dt className="text-xs text-muted-foreground">Current rates</dt>
              <dd className="text-xs tabular-nums text-foreground">
                {perMin(w.inbound_rate_paise)}/min inbound · {perMin(w.outbound_rate_paise)}/min outbound
              </dd>
            </div>
            <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-4 px-5 py-3.5">
              <dt className="text-xs text-muted-foreground">Workspace</dt>
              <dd className="text-xs text-foreground">{tenantName || "CallPlus Workspace"}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Collapsible Rates & Credit Estimator */}
      <details className="group rounded-2xl border border-border bg-card px-5 py-3.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
          <span>Rates, credits &amp; calculator</span>
          <span className="text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="mt-4 border-t border-border/70 pt-4">
          <div className="overflow-x-auto rounded-xl border border-border/70">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-3.5 py-2 font-medium">Top-up</th>
                  <th className="px-3.5 py-2 font-medium">Inbound call</th>
                  <th className="px-3.5 py-2 font-medium">Outbound call</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {w.rate_table.map((r) => (
                  <tr key={r.from_paise} className={cn(r === tier && w.can_topup && "bg-primary/5 font-medium")}>
                    <td className="px-3.5 py-2 tabular-nums">
                      {formatMoney(r.from_paise).replace(".00", "")} to {formatMoney(r.to_paise).replace(".00", "")}
                    </td>
                    <td className="px-3.5 py-2 tabular-nums">{perMin(r.inbound_paise)}/min</td>
                    <td className="px-3.5 py-2 tabular-nums">{perMin(r.outbound_paise)}/min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {w.price_card && (
            <CreditEstimate rows={[...w.price_card.india, ...w.price_card.messages]} balancePaise={w.balance_paise} />
          )}
        </div>
      </details>

      {/* Wallet Ledger History */}
      <details className="group rounded-2xl border border-border bg-card px-5 py-3.5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
          <span>Recent wallet transactions</span>
          <span className="text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="mt-4 border-t border-border/70 pt-3">
          {(topups.data?.length ?? 0) > 0 && (
            <ul className="divide-y divide-border/60 text-sm">
              {topups.data!.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    {formatDate(t.paid_at)} · {formatMoney(t.amount_paise)} credit · paid {formatMoney(t.total_paise)}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => openInvoice(t.id)} aria-label={`Open invoice ${t.invoice_number ?? ""}`}>
                    <FileText className="mr-1.5 h-3.5 w-3.5" /> {t.invoice_number}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {(txs.data?.length ?? 0) === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">Nothing yet. Calls and messages appear here once your wallet is in use.</p>
          ) : (
            <ul className="divide-y divide-border/60 text-sm">
              {txs.data!.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    {t.description}
                    <span className="ml-2 text-xs text-muted-foreground">{formatDate(t.created_at)}</span>
                  </span>
                  <span className={cn("tabular-nums font-medium", t.amount_paise >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-foreground")}>
                    {t.amount_paise >= 0 ? "+" : "−"}{formatMoney(Math.abs(t.amount_paise))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {/* Plans Comparison Modal (Screenshot 4 style) */}
      <Dialog open={plansOpen} onOpenChange={setPlansOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="text-xl font-semibold">CallPlus Plans &amp; Pay-As-You-Go</DialogTitle>
            <DialogDescription>
              Start with pay-as-you-go from ₹200 or pick a monthly bundle. All plans connect with Razorpay.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t) => (
              <div
                key={t.name}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-5",
                  t.featured ? "border-primary bg-primary/5" : "border-border bg-card",
                )}
              >
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t.name}</p>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
                    {t.monthly === 0 ? "₹0" : `₹${t.monthly.toLocaleString("en-IN")}`}
                    <span className="text-xs font-normal text-muted-foreground">/month</span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.tag}</p>
                  <ul className="mt-4 space-y-2 border-t border-border/70 pt-4 text-xs text-foreground/90">
                    {t.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  size="sm"
                  variant={t.featured ? "default" : "outline"}
                  className="mt-5 w-full rounded-full text-xs"
                  onClick={() => {
                    if (t.monthly > 0) setAmount(t.monthly)
                    setPlansOpen(false)
                    document.getElementById("buy-credits")?.scrollIntoView({ behavior: "smooth" })
                  }}
                >
                  {t.monthly === 0 ? "Use Pay-as-you-go (Min ₹200)" : `Top up ₹${t.monthly.toLocaleString("en-IN")}`}
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
