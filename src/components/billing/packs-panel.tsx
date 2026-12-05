"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Info, Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { PaymentChoice } from "@/components/billing/payment-choice"
import {
  PACK_ORDER,
  allowanceText,
  apiCreatePackPurchase,
  apiGetMyPacks,
  apiGetPackCatalogue,
  apiGetPackQuote,
  apiVerifyPackPurchase,
  isBundle,
  type PackCode,
  type PackInfo,
  type PackMeter,
} from "@/lib/api/packs"
import { apiGetWallet } from "@/lib/api/wallet"
import { getApiErrorMessage } from "@/lib/api/client"
import { openOrderCheckout } from "@/lib/razorpay"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn, formatMoney, formatUsdFromPaise } from "@/lib/utils"

const shortDate = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

const NAMES: Record<PackCode, string> = { call: "Call", whatsapp: "WhatsApp", email_sms: "Email" }

const LOOK: Record<PackCode, { Icon: typeof Phone; tint: string; bar: string }> = {
  call: { Icon: Phone, tint: "bg-sky-100 text-sky-700", bar: "bg-sky-500" },
  whatsapp: { Icon: MessageCircle, tint: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500" },
  email_sms: { Icon: Mail, tint: "bg-violet-100 text-violet-700", bar: "bg-violet-500" },
}

function PackMeters({ meters, bar }: { meters: PackMeter[]; bar: string }) {
  return (
    <ul className="space-y-2.5">
      {meters.map((m) => {
        const pct = Math.min(m.percent ?? 0, 100)
        return (
          <li key={m.key}>
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="text-muted-foreground">{m.label}</span>
              <span className="font-medium tabular-nums text-foreground">
                {m.used.toLocaleString("en-IN")}
                <span className="font-normal text-muted-foreground"> / {(m.limit ?? 0).toLocaleString("en-IN")}</span>
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10"
              role="progressbar"
              aria-label={m.label}
              aria-valuenow={Math.round(m.percent ?? 0)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={cn("h-full rounded-full transition-[width] duration-500", pct >= 90 ? "bg-red-500" : bar)} style={{ width: `${pct}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

/** One line of the plan: what it includes and, while the plan runs, how much of it is used. */
function Included({ pack, meters, active }: { pack: PackInfo; meters: PackMeter[]; active: boolean }) {
  const { Icon, tint, bar } = LOOK[pack.code]
  return (
    <li className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", tint)} aria-hidden>
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-foreground">{NAMES[pack.code]}</p>
        <p className="text-[13px] text-muted-foreground">{allowanceText(pack.code, pack.allowances).join(", ")}</p>
        {active && meters.length ? <div className="mt-2"><PackMeters meters={meters} bar={bar} /></div> : null}
      </div>
    </li>
  )
}

/** Everything about buying: all prices in one card, the total, who to invoice, and how to pay. */
export function PacksPanel() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const tenantName = useAuthStore((s) => s.currentTenant?.name ?? "")
  const catalogue = useQuery({ queryKey: ["pack-catalogue"], queryFn: apiGetPackCatalogue, enabled: canManage })
  const mine = useQuery({ queryKey: ["my-packs"], queryFn: apiGetMyPacks, enabled: canManage })
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet, enabled: canManage })

  const [chosen, setChosen] = useState<PackCode[]>([])
  const [name, setName] = useState<string | null>(null)
  const [gstin, setGstin] = useState<string | null>(null)
  const [editingInvoice, setEditingInvoice] = useState(false)
  const savedName = wallet.data?.billing_profile.billing_name ?? ""
  const savedGstin = wallet.data?.billing_profile.gstin ?? ""
  const billingName = name ?? savedName
  const billingGstin = gstin ?? savedGstin
  const items = PACK_ORDER.filter((code) => chosen.includes(code))
  const stateCode = billingGstin.length === 15 ? billingGstin.slice(0, 2) : undefined

  const quote = useQuery({
    queryKey: ["pack-quote", items.join(","), stateCode ?? ""],
    queryFn: () => apiGetPackQuote(items, stateCode),
    enabled: canManage && items.length > 0,
    staleTime: 60_000,
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-packs"] })
    qc.invalidateQueries({ queryKey: ["pack-purchases"] })
    qc.invalidateQueries({ queryKey: ["billing-entitlements"] })
    qc.invalidateQueries({ queryKey: ["pack-catalogue"] })
  }

  const body = () => ({
    items,
    billing_name: billingName.trim() || undefined,
    gstin: billingGstin.trim() || null,
  })

  const pay = useMutation({
    mutationFn: async () => {
      const order = await apiCreatePackPurchase({ ...body(), provider: "razorpay" })
      const paid = await openOrderCheckout({
        keyId: order.key_id ?? "",
        orderId: order.order_id,
        amountPaise: order.amount_paise,
        name: "CallPlus plan",
        description: order.items.map((c) => NAMES[c]).join(" + "),
        prefill: { name: billingName.trim() || tenantName },
      })
      if (!paid) return null
      return apiVerifyPackPurchase(order.purchase_id, paid.paymentId, paid.signature)
    },
    onSuccess: (result) => {
      if (result) {
        toast.success("Plan active", { description: result.invoice_number ? `Invoice ${result.invoice_number}` : undefined })
        setChosen([])
      }
      refresh()
    },
    onError: (e) => toast.error("Payment failed", { description: getApiErrorMessage(e) }),
  })

  const payPal = useMutation({
    mutationFn: async () => {
      const order = await apiCreatePackPurchase({ ...body(), provider: "paypal" })
      if (!order.approve_url) throw new Error("PayPal did not open a payment page")
      return order
    },
    onSuccess: (order) => window.location.assign(order.approve_url!),
    onError: (e) => toast.error("PayPal payment failed", { description: getApiErrorMessage(e) }),
  })

  if (!canManage) return null
  if (catalogue.isLoading || mine.isLoading) return <Skeleton className="h-[34rem] w-full rounded-2xl" />
  if (catalogue.isError || !catalogue.data) {
    return <p className="text-sm text-destructive">{getApiErrorMessage(catalogue.error)}</p>
  }
  const cat = catalogue.data
  const held = mine.data?.held ?? {}
  const meters = mine.data?.meters ?? []
  const buying = isBundle(items)
  // The plan is active while every part of it runs; it ends when the first part does.
  const ends = PACK_ORDER.map((code) => held[code]?.expires_at).filter((d): d is string => !!d)
  const activeUntil = ends.length === PACK_ORDER.length ? ends.sort()[0] : undefined
  const q = quote.data
  const dollarRate = wallet.data?.paypal_inr_per_usd ?? 0
  const usd = (paise: number) => (dollarRate > 0 ? formatUsdFromPaise(paise, dollarRate) : "")
  const nameReady = billingName.trim().length >= 2
  const ready = cat.can_buy && items.length > 0 && !!q && nameReady
  const fmtUsd = q && dollarRate > 0 ? formatUsdFromPaise(q.total_paise, dollarRate) : ""
  const showInvoiceForm = !savedName || editingInvoice

  return (
    <section id="plans" aria-labelledby="packs-heading" className="scroll-mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
      <header className="p-5 pb-0">
        <h2 id="packs-heading" className="text-[19px] font-semibold tracking-[-0.02em]">Your plan: calls, WhatsApp and email</h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">
          One plan, one payment, one GST invoice, {cat.bundle.discount_percent}% less than buying each on its own. Prices are before GST. Dollar amounts follow the live rate and cover PayPal’s charges.
        </p>
        {!cat.can_buy && cat.why_not ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" role="status">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> {cat.why_not}
          </p>
        ) : null}
      </header>

      <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,1fr)_17rem]">
        <ul className="divide-y divide-border">
          {PACK_ORDER.map((code) => {
            const pack = cat.packs.find((p) => p.code === code)
            return pack ? (
              <Included key={code} pack={pack} meters={meters.filter((m) => m.pack === code)} active={!!held[code]} />
            ) : null
          })}
        </ul>

        <div className="flex flex-col rounded-2xl bg-foreground/[0.03] p-4">
          {activeUntil ? (
            <p className="mb-3 flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden /> Active until {shortDate(activeUntil)}
            </p>
          ) : null}
          <p className="flex items-baseline gap-2">
            <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground" data-testid="plan-price">{formatMoney(cat.bundle.price_paise)}</span>
            <span className="text-[13px] tabular-nums text-muted-foreground line-through">{formatMoney(cat.bundle.list_price_paise)}</span>
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="rounded-full bg-primary/15 px-2 py-0.5 font-semibold text-primary">Save {formatMoney(cat.bundle.discount_paise)}</span>
            {usd(cat.bundle.price_paise) ? (
              <span className="rounded-full bg-[#fff4d6] px-2.5 py-0.5 font-semibold tabular-nums text-[#6b4e00]">PayPal {usd(cat.bundle.price_paise)}</span>
            ) : null}
          </p>
          <p className="mt-2 text-[12px] text-muted-foreground">{cat.period_days} days. GST is added when you pay.</p>
          <Button
            type="button"
            className="mt-4 h-10 w-full rounded-xl"
            variant={buying ? "outline" : "default"}
            disabled={!cat.can_buy}
            aria-pressed={buying}
            onClick={() => setChosen(buying ? [] : [...PACK_ORDER])}
          >
            {buying ? "Cancel" : activeUntil ? "Renew plan" : "Buy plan"}
          </Button>
        </div>
      </div>

      <div className="space-y-5 border-t border-border p-5" aria-live="polite" aria-label="Your order">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Your order</h3>
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-foreground/[0.02] px-4 py-6 text-center text-[13.5px] text-muted-foreground">
            Click Buy plan to see your total and pay.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 md:items-start">
            {quote.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : q ? (
              <dl className="space-y-1.5 text-[13.5px]" data-testid="pack-summary">
                <div className="flex justify-between gap-3">
                  <dt className="text-foreground">Plan: {items.map((c) => NAMES[c]).join(" + ")}</dt>
                  <dd className="tabular-nums">{formatMoney(q.list_price_paise)}</dd>
                </div>
                {q.discount_paise > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Plan discount</dt>
                    <dd className="tabular-nums">-{formatMoney(q.discount_paise)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between text-muted-foreground">
                  <dt>GST {q.gst_percent}%</dt>
                  <dd className="tabular-nums">{formatMoney(q.gst_paise)}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-border pt-2.5">
                  <dt className="font-semibold">Total</dt>
                  <dd className="text-right">
                    <span className="block text-[22px] font-semibold tracking-[-0.02em] tabular-nums" data-testid="pack-total">{formatMoney(q.total_paise)}</span>
                    {fmtUsd ? <span className="mt-1 inline-flex rounded-full bg-[#fff4d6] px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[#6b4e00]" data-testid="pack-total-usd">PayPal {fmtUsd}</span> : null}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-destructive">{getApiErrorMessage(quote.error)}</p>
            )}

            {showInvoiceForm ? (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
                <div className="space-y-1.5">
                  <Label htmlFor="pack-name">Name on the invoice</Label>
                  <Input id="pack-name" value={billingName} onChange={(e) => setName(e.target.value)} placeholder="Your company" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pack-gstin">GSTIN (optional)</Label>
                  <Input id="pack-gstin" value={billingGstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} maxLength={15} placeholder="27AAPFU0939F1ZV" />
                </div>
              </div>
            ) : (
              <p className="flex flex-wrap items-center gap-x-2 text-[13.5px] text-muted-foreground">
                <span>
                  GST invoice to <span className="font-medium text-foreground">{billingName}</span>
                  {billingGstin ? <span className="font-mono"> · {billingGstin}</span> : null}
                </span>
                <button type="button" onClick={() => setEditingInvoice(true)} className="text-[13px] text-primary underline underline-offset-2 hover:no-underline">
                  Edit
                </button>
              </p>
            )}
          </div>
        )}

        {items.length > 0 ? (
          <PaymentChoice
            paypalEnabled={!!wallet.data?.paypal_enabled}
            dollars={fmtUsd}
            disabled={!ready}
            razorpayPending={pay.isPending}
            paypalPending={payPal.isPending}
            onRazorpay={() => pay.mutate()}
            onPaypal={() => payPal.mutate()}
            razorpayLabel={q ? `Pay ${formatMoney(q.total_paise)} with Razorpay` : "Pay with Razorpay"}
          />
        ) : null}
        {items.length > 0 && !nameReady ? <p className="text-[12px] text-muted-foreground">Add the name for the invoice to pay.</p> : null}

        <p className="flex items-start gap-2 border-t border-border pt-4 text-[11.5px] leading-snug text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
          Secure payment by Razorpay or PayPal. Your GST invoice appears below.
        </p>
      </div>
    </section>
  )
}
