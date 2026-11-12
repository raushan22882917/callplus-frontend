"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Info, Mail, MessageCircle, Phone, ShieldCheck, Sparkles } from "lucide-react"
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

const NAMES: Record<PackCode, string> = { call: "Call", whatsapp: "WhatsApp", email_sms: "Email + SMS" }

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

/** One pack as one line of the price list: what it is, what it includes, its price, and a button to pick it. */
/** One pack as a card: what it is, what it includes, its price in rupees and dollars, and a button to pick it. */
function PackCard({
  pack,
  selected,
  expiresAt,
  meters,
  disabled,
  usd,
  onToggle,
}: {
  pack: PackInfo
  selected: boolean
  expiresAt?: string
  meters: PackMeter[]
  disabled: boolean
  /** The same price in dollars, or "" when the exchange rate is not known. */
  usd: string
  onToggle: () => void
}) {
  const { Icon, tint, bar } = LOOK[pack.code]
  return (
    <li
      className={cn(
        "relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow",
        selected ? "border-primary shadow-[0_0_0_3px_rgba(59,139,255,0.18)]" : "border-border hover:shadow-[0_8px_24px_-16px_rgba(15,23,42,0.35)]",
      )}
    >
      <div className={cn("h-1", bar)} aria-hidden />
      <div className="flex flex-1 flex-col p-5">
      {selected ? (
        <span className="absolute right-4 top-5 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden>
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      ) : null}
      <div className="flex items-center gap-3 pr-8">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", tint)} aria-hidden>
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">{pack.name}</h3>
          <ul className="text-[13px] leading-snug text-muted-foreground">
            {allowanceText(pack.code, pack.allowances).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 rounded-xl bg-foreground/[0.03] px-3.5 py-3">
        <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">{formatMoney(pack.price_paise)}</p>
        {usd ? (
          <p className="mt-2 inline-flex rounded-full bg-[#fff4d6] px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[#6b4e00]" aria-label={`About ${usd} US dollars`}>
            PayPal {usd}
          </p>
        ) : null}
        <p className="mt-2 text-[12px] text-muted-foreground">30 days. GST is added when you pay.</p>
      </div>

      {expiresAt ? (
        <div className="mt-4 space-y-3 rounded-xl bg-foreground/[0.04] p-3">
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden /> Active until {shortDate(expiresAt)}
          </p>
          {meters.length ? <PackMeters meters={meters} bar={bar} /> : null}
        </div>
      ) : null}

      <div className="mt-auto pt-4">
        <Button
          type="button"
          variant={selected ? "default" : "outline"}
          className="h-10 w-full rounded-xl"
          disabled={disabled}
          aria-pressed={selected}
          aria-label={`${selected ? "Remove" : expiresAt ? "Renew" : "Choose"} ${NAMES[pack.code]} pack`}
          onClick={onToggle}
        >
          {selected ? "Selected" : expiresAt ? "Renew" : "Choose"}
        </Button>
      </div>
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
        name: "Channel packs",
        description: order.items.map((c) => NAMES[c]).join(" + "),
        prefill: { name: billingName.trim() || tenantName },
      })
      if (!paid) return null
      return apiVerifyPackPurchase(order.purchase_id, paid.paymentId, paid.signature)
    },
    onSuccess: (result) => {
      if (result) {
        toast.success("Pack active", { description: result.invoice_number ? `Invoice ${result.invoice_number}` : undefined })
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
  const toggle = (code: PackCode) => setChosen((cur) => (cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]))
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
        <h2 id="packs-heading" className="text-[19px] font-semibold tracking-[-0.02em]">Choose your pack</h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">
          Pay for one pack, or take all three and save {cat.bundle.discount_percent}%. Prices are before GST. Dollar amounts follow the live rate and cover PayPal’s charges.
        </p>
        {!cat.can_buy && cat.why_not ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" role="status">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> {cat.why_not}
          </p>
        ) : null}
      </header>

      <ul className="grid gap-4 p-5 md:grid-cols-3">
        {cat.packs.map((pack) => (
          <PackCard
            key={pack.code}
            pack={pack}
            selected={items.includes(pack.code)}
            expiresAt={held[pack.code]?.expires_at}
            meters={meters.filter((m) => m.pack === pack.code && held[pack.code])}
            disabled={!cat.can_buy}
            usd={usd(pack.price_paise)}
            onToggle={() => toggle(pack.code)}
          />
        ))}
      </ul>

      <div className={cn("relative mx-5 mb-5 rounded-2xl border-2 p-5", isBundle(items) ? "border-primary bg-primary/[0.06]" : "border-primary/25 bg-primary/[0.04]")}>
        <span className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 text-[11px] font-semibold text-primary-foreground">
          <Sparkles className="h-3 w-3" /> Recommended
        </span>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex -space-x-2" aria-hidden>
              {PACK_ORDER.map((code) => {
                const { Icon, tint } = LOOK[code]
                return (
                  <span key={code} className={cn("grid h-10 w-10 place-items-center rounded-full ring-2 ring-card", tint)}>
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </span>
                )
              })}
            </span>
            <div>
              <p className="flex flex-wrap items-center gap-2 text-[16px] font-semibold text-foreground">
                All three together
                <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {cat.bundle.discount_percent}% off
                </span>
              </p>
              <p className="text-[13px] text-muted-foreground">Call + WhatsApp + Email and SMS</p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="sm:text-right">
              <p className="flex items-baseline gap-2 sm:justify-end">
                <span className="text-[13px] tabular-nums text-muted-foreground line-through">{formatMoney(cat.bundle.list_price_paise)}</span>
                <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">{formatMoney(cat.bundle.price_paise)}</span>
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {usd(cat.bundle.price_paise) ? <span className="font-semibold text-[#6b4e00]">PayPal {usd(cat.bundle.price_paise)}</span> : null}
                <span className={usd(cat.bundle.price_paise) ? "ml-1.5" : ""}>{cat.period_days} days, GST at checkout</span>
              </p>
            </div>
            <Button
              type="button"
              variant={isBundle(items) ? "outline" : "default"}
              className="h-10 rounded-xl"
              disabled={!cat.can_buy}
              onClick={() => setChosen(isBundle(items) ? [] : [...PACK_ORDER])}
            >
              {isBundle(items) ? "Clear" : `All three: save ${formatMoney(cat.bundle.discount_paise)}`}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-5 border-t border-border p-5" aria-live="polite" aria-label="Your order">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Your order</h3>
        {items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-foreground/[0.02] px-4 py-6 text-center text-[13.5px] text-muted-foreground">
            Choose a pack above to see your total and pay.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 md:items-start">
            {quote.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : q ? (
              <dl className="space-y-1.5 text-[13.5px]" data-testid="pack-summary">
                <div className="flex justify-between gap-3">
                  <dt className="text-foreground">{items.map((c) => NAMES[c]).join(" + ")}</dt>
                  <dd className="tabular-nums">{formatMoney(q.list_price_paise)}</dd>
                </div>
                {q.discount_paise > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Bundle discount</dt>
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
          Secure payment by Razorpay or PayPal. Your GST invoice appears under Invoices.
        </p>
      </div>
    </section>
  )
}
