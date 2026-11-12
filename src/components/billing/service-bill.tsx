"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Check } from "lucide-react"
import { toast } from "sonner"
import {
  apiCreateTopup,
  apiGetWallet,
  apiGetWalletUsage,
  apiSaveBillingProfile,
  apiSaveServices,
  apiVerifyTopup,
  gstOn,
  type PriceRow,
  type WalletSummary,
} from "@/lib/api/wallet"
import { getApiErrorMessage } from "@/lib/api/client"
import { openOrderCheckout } from "@/lib/razorpay"
import { formatMoney, formatUsdFromPaise } from "@/lib/utils"
import { PaymentChoice } from "@/components/billing/payment-choice"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAuthStore } from "@/lib/stores/auth-store"

const creditsOf = (paise: number) => Number((paise / 100).toFixed(2)).toLocaleString("en-IN")

const CALL_LINES = new Set(["browser", "inbound", "outbound", "international"])

type ServiceChoice = NonNullable<WalletSummary["services"]>

const ALL_ON: ServiceChoice = { calls: true, whatsapp: true, sms: true, email: true }

const SERVICE_CARDS: { key: keyof ServiceChoice; label: string; detail: string }[] = [
  { key: "calls", label: "Calls", detail: "Browser, inbound, outbound, other countries" },
  { key: "whatsapp", label: "WhatsApp", detail: "Messages on WhatsApp" },
  { key: "sms", label: "SMS", detail: "Text messages" },
  { key: "email", label: "Email", detail: "Email to customers" },
]

function rateFor(id: string, india: PriceRow[], messages: PriceRow[], abroad: PriceRow[]): string {
  const row = [...india, ...messages, ...abroad].find((item) => item.id === id)
  if (!row) return "—"
  return `${creditsOf(row.paise)} credits / ${row.unit}`
}

function usedLabel(units: number, unit: string) {
  if (units === 0) return unit === "minute" ? "0 min" : "0"
  return unit === "minute" ? `${units.toLocaleString("en-IN")} min` : units.toLocaleString("en-IN")
}

function serviceOf(id: string): keyof ServiceChoice {
  if (CALL_LINES.has(id)) return "calls"
  if (id === "whatsapp" || id === "sms" || id === "email") return id
  return "calls"
}

type QuoteRow = { id: string; label: string; unit: "minute" | "message"; paise: number; max: number; step: number }

function quoteRows(chosen: ServiceChoice, india: PriceRow[], messages: PriceRow[], abroad: PriceRow | undefined): QuoteRow[] {
  const rows: QuoteRow[] = []
  if (chosen.calls) {
    for (const row of india) rows.push({ id: row.id, label: row.label, unit: "minute", paise: row.paise, max: 10_000, step: 10 })
    if (abroad) {
      rows.push({
        id: "international",
        label: abroad.label,
        unit: "minute",
        paise: abroad.paise,
        max: 5_000,
        step: 10,
      })
    }
  }
  for (const row of messages) {
    const key = serviceOf(row.id)
    if (key !== "calls" && chosen[key]) {
      rows.push({ id: row.id, label: row.label, unit: "message", paise: row.paise, max: 50_000, step: 50 })
    }
  }
  return rows
}

function UsageQuote({
  chosen,
  india,
  messages,
  countries,
  wallet,
}: {
  chosen: ServiceChoice
  india: PriceRow[]
  messages: PriceRow[]
  countries: PriceRow[]
  wallet: WalletSummary
}) {
  const gstPercent = wallet.gst_percent
  const paypalInrPerUsd = wallet.paypal_enabled ? wallet.paypal_inr_per_usd : undefined
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const tenantName = useAuthStore((s) => s.currentTenant?.name ?? "")
  const qc = useQueryClient()
  const [qty, setQty] = useState<Record<string, number>>({})
  const [customRupees, setCustomRupees] = useState<number | null>(null)
  const abroad = countries[0]
  const rows = quoteRows(chosen, india, messages, abroad)
  const lines = rows.map((row) => {
    const count = Math.min(row.max, Math.max(0, qty[row.id] ?? 0))
    return { ...row, count, charge: count * row.paise }
  })
  const subtotal = lines.reduce((sum, line) => sum + line.charge, 0)
  const minRupees = Math.ceil((wallet.min_topup_paise || 10000) / 100)
  const maxRupees = Math.floor((wallet.max_topup_paise || 5_000_000) / 100)
  const quotedRupees = subtotal <= 0 ? 0 : Math.ceil(subtotal / 100)
  const suggested = quotedRupees <= 0 ? minRupees : Math.min(maxRupees, Math.max(minRupees, quotedRupees))
  const creditRupees = customRupees == null ? suggested : Math.min(maxRupees, Math.max(0, customRupees))
  const gst = creditRupees > 0 ? gstOn(creditRupees, gstPercent) : 0
  const payable = creditRupees * 100 + gst
  const paypalDollars = payable > 0 && paypalInrPerUsd ? formatUsdFromPaise(payable, paypalInrPerUsd) : ""
  const anyOn = rows.length > 0
  const [invoiceName, setInvoiceName] = useState(wallet.billing_profile.billing_name ?? "")
  const hasName = !!(wallet.billing_profile.billing_name || invoiceName.trim().length >= 2)
  const canPay = canManage && wallet.can_topup && creditRupees >= minRupees && creditRupees <= maxRupees && hasName

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["wallet"] })
    qc.invalidateQueries({ queryKey: ["wallet-transactions"] })
    qc.invalidateQueries({ queryKey: ["wallet-topups"] })
    qc.invalidateQueries({ queryKey: ["wallet-usage"] })
  }

  const ensureName = async () => {
    if (wallet.billing_profile.billing_name) return
    await apiSaveBillingProfile({ billing_name: invoiceName.trim() })
  }

  const payRazorpay = useMutation({
    mutationFn: async () => {
      await ensureName()
      const order = await apiCreateTopup(creditRupees, "razorpay")
      const paid = await openOrderCheckout({
        keyId: order.key_id ?? "",
        orderId: order.order_id,
        amountPaise: order.amount_paise,
        name: "CallPlus",
        description: `${formatMoney(order.credit_paise)} credit`,
        prefill: { name: invoiceName.trim() || tenantName },
      })
      if (!paid) return null
      return apiVerifyTopup(order.topup_id, paid.paymentId, paid.signature)
    },
    onSuccess: (result) => {
      if (result) toast.success("Paid", { description: `Balance ${formatMoney(result.balance_paise)}` })
      refresh()
    },
    onError: (error) => toast.error("Razorpay payment did not finish", { description: getApiErrorMessage(error) }),
  })

  const payPayPal = useMutation({
    mutationFn: async () => {
      await ensureName()
      const order = await apiCreateTopup(creditRupees, "paypal")
      if (!order.approve_url) throw new Error("PayPal did not open a payment page")
      window.location.assign(order.approve_url)
    },
    onError: (error) => toast.error("PayPal payment did not finish", { description: getApiErrorMessage(error) }),
  })

  return (
    <div className="p-5">
      {!anyOn ? (
        <p className="text-sm text-stone-500">Turn a service on to estimate it. You can still pay for credit on the right.</p>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_16.5rem]">
          <div className="min-w-0">
          {anyOn ? (
            <>
              <p className="mb-1 text-[13px] text-muted-foreground">How much do you expect to use? Type a number to see the cost.</p>
              <ul className="divide-y divide-border">
                {lines.map((line) => (
                  <li key={line.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                    <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                      <label htmlFor={`quote-${line.id}`} className="block truncate text-sm font-medium text-stone-900">{line.label}</label>
                      <p className="text-[13px] text-muted-foreground">{creditsOf(line.paise)} credits / {line.unit}</p>
                    </div>
                    <input
                      id={`quote-${line.id}`}
                      aria-label={`${line.label} amount`}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={line.max}
                      step={line.step}
                      value={line.count || ""}
                      placeholder="0"
                      onChange={(e) => setQty((current) => ({ ...current, [line.id]: Number(e.target.value) || 0 }))}
                      className="h-9 w-24 rounded-md border border-border bg-background px-2 text-right text-sm tabular-nums"
                    />
                    <span className="w-9 shrink-0 text-[13px] text-muted-foreground">{line.unit === "minute" ? "min" : "msgs"}</span>
                    <span className={`ml-auto w-20 shrink-0 text-right text-sm tabular-nums ${line.charge > 0 ? "font-medium text-stone-900" : "text-stone-400"}`}>
                      {formatMoney(line.charge)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          </div>
          <div className="rounded-lg border border-border bg-background p-4 lg:sticky lg:top-4" data-testid="usage-quote">
            <p className="text-[13px] font-medium text-muted-foreground">Pay now</p>
            <div className="mt-3 space-y-1.5">
              <label htmlFor="quote-credit" className="text-sm font-medium text-stone-900">Credit to add (₹)</label>
              <Input
                id="quote-credit"
                type="number"
                inputMode="numeric"
                min={minRupees}
                max={maxRupees}
                value={creditRupees || ""}
                onChange={(e) => setCustomRupees(parseInt(e.target.value, 10) || 0)}
              />
            </div>
            {subtotal > 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">Your estimate is {formatMoney(subtotal)}.</p>
            ) : null}
            <dl className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">Credit</dt>
                <dd className="tabular-nums">{creditRupees > 0 ? formatMoney(creditRupees * 100) : "—"}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted-foreground">GST {gstPercent}%</dt>
                <dd className="tabular-nums">{creditRupees > 0 ? formatMoney(gst) : "—"}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 font-medium">
                <dt>Total</dt>
                <dd className="text-lg tabular-nums">{creditRupees > 0 ? formatMoney(payable).replace(".00", "") : "—"}</dd>
              </div>
            </dl>
            {quotedRupees > 0 && quotedRupees < minRupees ? (
              <p className="mt-2 text-[13px] text-muted-foreground">The smallest payment is {formatMoney(minRupees * 100).replace(".00", "")}, so the credit is raised to that.</p>
            ) : null}
            {paypalInrPerUsd ? <p className="mt-2 text-[13px] text-muted-foreground">PayPal charges US dollars at today’s rate. The wallet is credited in rupees.</p> : null}
            {!wallet.billing_profile.billing_name ? (
              <div className="mt-3 space-y-1.5">
                <label htmlFor="quote-invoice-name" className="text-[13px] font-medium text-stone-900">Name on the invoice</label>
                <Input id="quote-invoice-name" value={invoiceName} onChange={(e) => setInvoiceName(e.target.value)} placeholder="Your company" />
              </div>
            ) : null}
            {!wallet.can_topup ? (
              <p className="mt-3 text-[13px] text-muted-foreground">{wallet.cannot_topup_reason}</p>
            ) : (
              <div className="mt-4">
                <PaymentChoice
                  paypalEnabled={!!wallet.paypal_enabled}
                  dollars={paypalDollars}
                  disabled={!canPay}
                  razorpayPending={payRazorpay.isPending}
                  paypalPending={payPayPal.isPending}
                  onRazorpay={() => payRazorpay.mutate()}
                  onPaypal={() => payPayPal.mutate()}
                  razorpayLabel={`Pay ${creditRupees > 0 ? formatMoney(payable).replace(".00", "") : ""} with Razorpay`}
                />
              </div>
            )}
          </div>
        </div>
    </div>
  )
}

/** The month's bill: the workspace turns on the services it wants, and only those are charged. */
export function ServiceBill() {
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const qc = useQueryClient()
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet })
  const usage = useQuery({ queryKey: ["wallet-usage"], queryFn: apiGetWalletUsage })
  const save = useMutation({
    mutationFn: apiSaveServices,
    onSuccess: (next) => {
      qc.setQueryData(["wallet"], next)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  if (wallet.isLoading || usage.isLoading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-stone-500">
        <Spinner className="h-4 w-4 animate-spin" /> Adding up this month…
      </div>
    )
  }
  if (wallet.isError || usage.isError || !wallet.data || !usage.data) {
    return <p className="text-sm text-destructive">{getApiErrorMessage(wallet.error || usage.error)}</p>
  }

  const card = wallet.data.price_card
  const india = card?.india ?? []
  const messages = card?.messages ?? []
  const countries = card?.international ?? []
  const lines = usage.data.services
  const chosen = { ...ALL_ON, ...wallet.data.services }
  const month = new Date(usage.data.period_start).toLocaleDateString("en-IN", { month: "long", year: "numeric" })

  const toggle = (key: keyof ServiceChoice, on: boolean) => {
    if (!canManage || save.isPending) return
    save.mutate({ ...chosen, [key]: on })
  }

  return (
    <section className="rounded-lg border border-border bg-card" aria-labelledby="service-bill-heading">
      <div className="border-b border-border p-5">
        <h2 id="service-bill-heading" className="text-base font-semibold text-stone-900">Services</h2>
        <p className="mt-0.5 text-sm text-stone-500">Only what you switch on is charged. {month}.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Services">
          {SERVICE_CARDS.map((service) => {
            const on = chosen[service.key]
            return (
              <button
                key={service.key}
                type="button"
                aria-pressed={on}
                title={service.detail}
                disabled={!canManage || save.isPending}
                onClick={() => toggle(service.key, !on)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${on ? "border-primary bg-primary/10 text-stone-900" : "border-border bg-background text-stone-500 hover:text-stone-900"}`}
              >
                {on ? <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} /> : <span className="h-3.5 w-3.5 rounded-full border border-stone-400/60" aria-hidden />}
                {service.label}
              </button>
            )
          })}
        </div>
      </div>
      <UsageQuote
        chosen={chosen}
        india={india}
        messages={messages}
        countries={countries}
        wallet={wallet.data}
      />
      <details className="border-t border-border">
        <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-stone-900">Already used this month · {formatMoney(usage.data.total_paise)}</summary>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-stone-500">
              <th className="px-5 py-2 font-medium">Already used this month</th>
              <th className="px-3 py-2 font-medium">Price</th>
              <th className="px-3 py-2 font-medium">Used</th>
              <th className="px-5 py-2 text-right font-medium">Charged</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const on = chosen[serviceOf(line.id)]
              return (
                <tr key={line.id} className={`border-b border-border last:border-b-0 ${on ? "" : "opacity-50"}`}>
                  <td className="px-5 py-2.5 text-stone-900">
                    {line.label}
                    {!on ? <span className="ml-2 text-xs text-stone-500">Off</span> : null}
                  </td>
                  <td className="px-3 py-2.5 text-stone-500">{on ? rateFor(line.id, india, messages, countries) : "—"}</td>
                  <td className="px-3 py-2.5 tabular-nums text-stone-600">{usedLabel(line.units, line.unit)}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-stone-900">{formatMoney(line.paise)}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="px-5 py-3 font-medium text-stone-900" colSpan={3}>Charged this month</td>
              <td className="px-5 py-3 text-right text-base font-semibold tabular-nums text-stone-900">{formatMoney(usage.data.total_paise)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      </details>
    </section>
  )
}
