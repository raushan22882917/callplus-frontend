"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertTriangle, FileText, Wallet } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import {
  apiCaptureTopup,
  apiCreateTopup,
  apiGetTopupInvoice,
  apiGetWallet,
  apiListWalletTopups,
  apiListWalletTransactions,
  apiSaveBillingProfile,
  apiVerifyTopup,
  gstOn,
  rateFor,
  type PriceRow,
  type WalletSummary,
} from "@/lib/api/wallet"
import { getApiErrorMessage } from "@/lib/api/client"
import { openOrderCheckout } from "@/lib/razorpay"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate, formatMoney, formatUsdFromPaise } from "@/lib/utils"
import { PayPalCheckoutButton } from "@/components/billing/paypal-button"
import { PaymentChoice } from "@/components/billing/payment-choice"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

const QUICK = [500, 1000, 2000, 5000, 10000]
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
    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
      <div className="space-y-1.5">
        <Label htmlFor="credit-what">What to estimate</Label>
        <select
          id="credit-what"
          value={row.id}
          onChange={(e) => setId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
        >
          {rows.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label} · {creditsOf(item.paise)} credits / {item.unit}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="credit-qty">{row.unit === "minute" ? "Minutes" : "Messages"}</Label>
        <Input
          id="credit-qty"
          type="number"
          inputMode="numeric"
          min={1}
          value={qty || ""}
          onChange={(e) => setQty(parseInt(e.target.value, 10) || 0)}
        />
      </div>
      <p className="text-sm" data-testid="credit-estimate">
        {safeQty} {row.unit}
        {safeQty === 1 ? "" : "s"} use <span className="font-medium">{creditsOf(cost)} credits</span>
        {" "}({formatMoney(cost)}).{" "}
        {left >= 0
          ? `${creditsOf(left)} credits would remain.`
          : `That is ${creditsOf(-left)} credits more than your balance.`}
      </p>
    </div>
  )
}

function BillingProfileForm({
  summary,
  onSaved,
  name,
  onNameChange,
}: {
  summary: WalletSummary
  onSaved: () => void
  name: string
  onNameChange: (value: string) => void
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
        <Label htmlFor="wb-name">Name on the invoice</Label>
        <Input id="wb-name" value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="Your company" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wb-gstin">GSTIN (optional)</Label>
        <Input id="wb-gstin" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} maxLength={15} placeholder="27AAPFU0939F1ZV" />
      </div>
      <Button type="submit" variant="outline" disabled={name.trim().length < 2 || save.isPending}>
        Save
      </Button>
    </form>
  )
}

export function WalletPanel() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const tenantName = useAuthStore((s) => s.currentTenant?.name ?? "")
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet, enabled: canManage })
  const txs = useQuery({ queryKey: ["wallet-transactions"], queryFn: () => apiListWalletTransactions(), enabled: canManage })
  const topups = useQuery({ queryKey: ["wallet-topups"], queryFn: apiListWalletTopups, enabled: canManage })
  const [amount, setAmount] = useState(1000)
  const [invoiceName, setInvoiceName] = useState<string | null>(null)
  const [editingProfile, setEditingProfile] = useState(false)
  const [paypalOrder, setPaypalOrder] = useState<{ topupId: string; approveUrl: string; usd: string } | null>(null)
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

  const topUp = useMutation({
    mutationFn: async () => {
      await ensureName()
      const order = await apiCreateTopup(amount)
      const paid = await openOrderCheckout({
        keyId: order.key_id ?? "",
        orderId: order.order_id,
        amountPaise: order.amount_paise,
        name: "Wallet top-up",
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

  const payPal = useMutation({
    mutationFn: async () => {
      await ensureName()
      const order = await apiCreateTopup(amount, "paypal")
      if (!order.approve_url) throw new Error("PayPal did not open a payment page")
      return order
    },
    onSuccess: (order) => {
      const usd = order.paypal_amount ? `$${order.paypal_amount}` : ""
      setPaypalOrder({
        topupId: order.topup_id,
        approveUrl: order.approve_url!,
        usd,
      })
      window.location.assign(order.approve_url!)
    },
    onError: (e) => toast.error("PayPal top-up failed", { description: getApiErrorMessage(e) }),
  })

  const confirmPayPal = useMutation({
    mutationFn: () => apiCaptureTopup(paypalOrder!.topupId),
    onSuccess: (result) => {
      toast.success("Wallet topped up", { description: `Balance ${formatMoney(result.balance_paise)}` })
      setPaypalOrder(null)
      refresh()
    },
    onError: (e) => toast.error("PayPal payment was not captured", { description: getApiErrorMessage(e) }),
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
  if (wallet.isLoading) return <Skeleton className="h-48 w-full" />
  if (wallet.isError || !wallet.data) {
    return <p className="text-sm text-destructive">{getApiErrorMessage(wallet.error)}</p>
  }
  const w = wallet.data
  const valid = amount * 100 >= w.min_topup_paise && amount * 100 <= w.max_topup_paise
  const tier = rateFor(w.rate_table, valid ? amount : w.min_topup_paise / 100)
  const gst = valid ? gstOn(amount, w.gst_percent) : 0
  const payable = valid ? amount * 100 + gst : 0
  const dollarRate = w.paypal_inr_per_usd ?? 0
  const paypalDollars = payable > 0 && dollarRate > 0 ? formatUsdFromPaise(payable, dollarRate) : ""
  const nameReady = nameShown.trim().length >= 2

  return (
    <section className="space-y-5 rounded-lg border border-border bg-card p-5" aria-labelledby="wallet-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="wallet-heading" className="flex items-center gap-2 text-base font-semibold">
            <Wallet className="h-4 w-4" /> Wallet
          </h2>
        </div>
        <div className="text-right">
          <p className="text-3xl font-semibold tabular-nums" data-testid="wallet-balance">{formatMoney(w.balance_paise)}</p>
          <p className="text-xs text-muted-foreground">
            {creditsOf(w.balance_paise)} credits · about {w.minutes_left_inbound.toLocaleString("en-IN")} min inbound or {w.minutes_left_outbound.toLocaleString("en-IN")} min outbound
          </p>
        </div>
      </div>

      {w.low && w.can_topup && (
        <p role="alert" className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {w.balance_paise <= 0
            ? "Balance is used up, so calls and messages are paused until you top up."
            : "Balance is low. Top up so calls keep going."}
        </p>
      )}

      {!w.can_topup ? (
        <p className="rounded-md border p-3 text-sm text-muted-foreground">{w.cannot_topup_reason}</p>
      ) : (
        <>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Top-up amount">
                {QUICK.map((q) => (
                  <Button key={q} type="button" size="sm" variant={amount === q ? "default" : "outline"} aria-pressed={amount === q} onClick={() => setAmount(q)}>
                    {formatMoney(q * 100).replace(".00", "")}
                  </Button>
                ))}
              </div>
              <div className="max-w-xs space-y-1.5">
                <Label htmlFor="wallet-amount">Credit to add (₹)</Label>
                <Input
                  id="wallet-amount"
                  type="number"
                  inputMode="numeric"
                  min={w.min_topup_paise / 100}
                  max={w.max_topup_paise / 100}
                  value={amount || ""}
                  onChange={(e) => setAmount(parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <div className="border-t border-border pt-4">
                {savedName && !editingProfile ? (
                  <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                    <span>
                      GST invoice to <span className="font-medium text-foreground">{savedName}</span>
                      {w.billing_profile.gstin ? <span className="font-mono"> · {w.billing_profile.gstin}</span> : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(true)}
                      className="text-[13px] text-primary underline underline-offset-2 hover:no-underline"
                    >
                      Edit
                    </button>
                  </p>
                ) : (
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium">GST invoice details</h3>
                    <BillingProfileForm
                      key={w.billing_profile.billing_name ?? "new"}
                      summary={w}
                      name={nameShown}
                      onNameChange={setInvoiceName}
                      onSaved={() => {
                        setEditingProfile(false)
                        refresh()
                      }}
                    />
                    {!nameReady && <p className="text-[13px] text-muted-foreground">Add a name before you can pay.</p>}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-4" data-testid="wallet-preview">
              <p className="text-[13px] font-medium text-muted-foreground">You pay</p>
              {valid && tier ? (
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">Credit</dt>
                    <dd className="tabular-nums">{formatMoney(amount * 100)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-muted-foreground">GST {w.gst_percent}%</dt>
                    <dd className="tabular-nums">{formatMoney(gst)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2 font-medium">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{formatMoney(payable)}</dd>
                  </div>
                </dl>
              ) : (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  Enter an amount from {formatMoney(w.min_topup_paise).replace(".00", "")} to {formatMoney(w.max_topup_paise).replace(".00", "")}.
                </p>
              )}
              {valid && tier ? (
                <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                  {perMin(tier.inbound_paise)}/min inbound, {perMin(tier.outbound_paise)}/min outbound. Credit is added in rupees.
                </p>
              ) : null}
              <div id="wallet-pay" className="mt-4">
                <PaymentChoice
                  paypalEnabled={!!w.paypal_enabled}
                  dollars={paypalDollars}
                  disabled={!valid || !nameReady}
                  razorpayPending={topUp.isPending}
                  paypalPending={payPal.isPending}
                  onRazorpay={() => topUp.mutate()}
                  onPaypal={() => payPal.mutate()}
                  razorpayLabel={valid ? `Pay ${formatMoney(payable)} with UPI or card` : "Pay"}
                />
              </div>
            </div>
          </div>
          {paypalOrder && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3 text-sm">
              <p className="text-muted-foreground">
                PayPal should have opened{paypalOrder.usd ? ` for ${paypalOrder.usd}` : ""}.
                If the credits are missing after you approved it, add them here.
              </p>
              <PayPalCheckoutButton dollars={paypalOrder.usd} onClick={() => window.open(paypalOrder.approveUrl, "_blank", "noopener,noreferrer")} className="w-auto px-6" />
              <Button type="button" size="sm" onClick={() => confirmPayPal.mutate()} disabled={confirmPayPal.isPending}>
                {confirmPayPal.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                I paid — add the credits
              </Button>
            </div>
          )}
        </>
      )}

      <details className="group border-t border-border pt-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
          Rates and prices
          <span className="text-[13px] font-normal text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden text-[13px] font-normal text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="pt-3">
        <h3 className="mb-2 text-sm font-medium">Rates before GST</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 pr-4 font-medium">Top-up</th>
                <th className="py-1 pr-4 font-medium">Inbound call</th>
                <th className="py-1 font-medium">Outbound call</th>
              </tr>
            </thead>
            <tbody>
              {w.rate_table.map((r) => (
                <tr key={r.from_paise} className={r === tier && w.can_topup ? "font-medium" : ""}>
                  <td className="py-1 pr-4">{formatMoney(r.from_paise).replace(".00", "")} to {formatMoney(r.to_paise).replace(".00", "")}</td>
                  <td className="py-1 pr-4">{perMin(r.inbound_paise)}/min</td>
                  <td className="py-1">{perMin(r.outbound_paise)}/min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          India phone rates fall as you add more credit. A browser call, your own Exotel number, messages, and calls outside India stay on the list below.
        </p>
        {w.price_card && (
          <div className="mt-4 space-y-3">
            <h3 className="text-sm font-medium">Credits, India and everywhere else</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">India</p>
                <ul className="space-y-1 text-sm">
                  {w.price_card.india.map((row) => (
                    <li key={row.id} className="flex justify-between gap-3">
                      <span>{row.label}</span>
                      <span className="shrink-0 tabular-nums">{creditsOf(row.paise)} / {row.unit}</span>
                    </li>
                  ))}
                  {w.price_card.messages.map((row) => (
                    <li key={row.id} className="flex justify-between gap-3">
                      <span>{row.label}</span>
                      <span className="shrink-0 tabular-nums">{creditsOf(row.paise)} / {row.unit}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-muted-foreground">
                Calls outside India are {creditsOf(w.price_card.international[0]?.paise ?? (w.own_line_paise ?? 250) + 1500)} credits a minute, for every country. A browser call or your own Exotel number stays at {creditsOf(w.own_line_paise ?? 250)} credits a minute. If the agent uses your own speech account, the voice part is not charged.
              </p>
            </div>
            <CreditEstimate
              rows={[...w.price_card.india, ...w.price_card.international, ...w.price_card.messages]}
              balancePaise={w.balance_paise}
            />
          </div>
        )}
        </div>
      </details>

      <details className="group border-t border-border pt-4">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
          History
          <span className="text-[13px] font-normal text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden text-[13px] font-normal text-muted-foreground group-open:inline">Hide</span>
        </summary>
        {(topups.data?.length ?? 0) > 0 && (
          <ul className="mt-3 divide-y text-sm">
            {topups.data!.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {formatDate(t.paid_at)} · {formatMoney(t.amount_paise)} credit · paid {formatMoney(t.total_paise)}
                  {t.charged_cents ? ` (PayPal ${formatMoney(t.charged_cents, "USD")})` : ""}
                </span>
                <Button size="sm" variant="ghost" onClick={() => openInvoice(t.id)} aria-label={`Open invoice ${t.invoice_number ?? ""}`}>
                  <FileText className="mr-1.5 h-3.5 w-3.5" /> {t.invoice_number}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {(txs.data?.length ?? 0) === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nothing yet. Calls and messages appear here once your wallet is in use.</p>
        ) : (
          <ul className="mt-3 divide-y text-sm">
            {txs.data!.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {t.description}
                  <span className="ml-2 text-xs text-muted-foreground">{formatDate(t.created_at)}</span>
                </span>
                <span className={`tabular-nums ${t.amount_paise >= 0 ? "text-emerald-700" : ""}`}>
                  {t.amount_paise >= 0 ? "+" : "−"}{formatMoney(Math.abs(t.amount_paise))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  )
}
