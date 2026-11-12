"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileText } from "lucide-react"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import {
  apiCheckoutInvoice,
  apiConfirmInvoice,
  apiConfirmInvoicePayPal,
  apiGetBillingInvoices,
} from "@/lib/api/endpoints"
import { apiGetPackInvoice, apiListPackPurchases, type PackCode } from "@/lib/api/packs"
import { apiGetTopupInvoice, apiGetWallet, apiListWalletTopups } from "@/lib/api/wallet"
import { openOrderCheckout } from "@/lib/razorpay"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatMoney, formatUsdFromPaise } from "@/lib/utils"
import { EmptyNotice } from "@/components/app/empty-state"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PayPalCheckoutButton } from "@/components/billing/paypal-button"

const PACK_NAMES: Record<PackCode, string> = { call: "Call", whatsapp: "WhatsApp", email_sms: "Email + SMS" }

const shortDate = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

/** One line in the list, whichever kind of payment it came from. */
interface Row {
  key: string
  date: string
  title: string
  amount: string
  status: string
  invoiceNumber: string | null
  /** Opens the tax invoice when there is one. */
  open?: () => Promise<string>
  /** A plan invoice still waiting to be paid. */
  payInvoice?: { id: string; amountPaise: number; currency: string }
}

async function showInvoice(load: () => Promise<string>) {
  try {
    const html = await load()
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }))
    window.open(url, "_blank", "noopener")
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e) {
    toast.error(getApiErrorMessage(e))
  }
}

/** Pay a plan invoice that is still open, with Razorpay or PayPal. */
function PayInvoiceButton({
  invoiceId,
  amountPaise,
  currency,
  dollarRate,
}: {
  invoiceId: string
  amountPaise: number
  currency: string
  dollarRate: number
}) {
  const queryClient = useQueryClient()
  const [paypal, setPaypal] = useState<{ id: string; url: string | null; dollars: string } | null>(null)
  const previewDollars = currency === "USD" ? formatMoney(amountPaise, "USD") : dollarRate > 0 ? formatUsdFromPaise(amountPaise, dollarRate) : ""
  const pay = useMutation({
    mutationFn: async () => {
      const order = await apiCheckoutInvoice(invoiceId)
      if (order.paypal_order_id) {
        setPaypal({
          id: order.paypal_order_id,
          url: order.paypal_approve_url,
          dollars: order.paypal_amount ? `$${order.paypal_amount}` : previewDollars,
        })
      }
      if (!order.key_id || !order.order_id) {
        if (order.paypal_approve_url) window.location.assign(order.paypal_approve_url)
        return null
      }
      const paid = await openOrderCheckout({
        keyId: order.key_id,
        orderId: order.order_id,
        amountPaise: order.amount_paise,
        name: "CallPlus",
        description: order.description,
      })
      if (!paid) return null
      return apiConfirmInvoice(invoiceId, order.order_id, paid.paymentId, paid.signature)
    },
    onSuccess: (result) => {
      if (result) toast.success("Invoice paid")
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] })
    },
    onError: (err: ApiErrorLike) => toast.error("Payment did not finish", { description: getApiErrorMessage(err) }),
  })
  const confirmPaypal = useMutation({
    mutationFn: () => apiConfirmInvoicePayPal(invoiceId, paypal?.id || ""),
    onSuccess: () => {
      toast.success("Invoice paid")
      setPaypal(null)
      queryClient.invalidateQueries({ queryKey: ["billing-invoices"] })
    },
    onError: (err: ApiErrorLike) => toast.error("PayPal did not finish", { description: getApiErrorMessage(err) }),
  })
  const openPaypal = useMutation({
    mutationFn: async () => {
      const order = await apiCheckoutInvoice(invoiceId)
      if (!order.paypal_approve_url) throw new Error("PayPal did not open a payment page")
      setPaypal({
        id: order.paypal_order_id || "",
        url: order.paypal_approve_url,
        dollars: order.paypal_amount ? `$${order.paypal_amount}` : previewDollars,
      })
      window.location.assign(order.paypal_approve_url)
    },
    onError: (err: ApiErrorLike) => toast.error("PayPal did not open", { description: getApiErrorMessage(err) }),
  })
  return (
    <div className="flex min-w-44 flex-col items-stretch gap-2">
      {currency === "INR" ? (
        <Button size="sm" className="text-xs" disabled={pay.isPending} onClick={() => pay.mutate()}>
          {pay.isPending ? "Opening…" : `Pay ${formatMoney(amountPaise, currency)} with Razorpay`}
        </Button>
      ) : null}
      {previewDollars ? (
        <PayPalCheckoutButton dollars={previewDollars} pending={openPaypal.isPending} onClick={() => openPaypal.mutate()} />
      ) : null}
      {paypal ? (
        <button type="button" className="text-[13px] text-muted-foreground underline" disabled={confirmPaypal.isPending} onClick={() => confirmPaypal.mutate()}>
          I approved it in PayPal
        </button>
      ) : null}
    </div>
  )
}

/** Every payment and its invoice in one list, newest first. */
export function InvoiceList() {
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const enabled = canManage && !!tenantId
  const packs = useQuery({ queryKey: ["pack-purchases"], queryFn: apiListPackPurchases, enabled, retry: false })
  const topups = useQuery({ queryKey: ["wallet-topups"], queryFn: apiListWalletTopups, enabled, retry: false })
  const plans = useQuery({ queryKey: ["billing-invoices", tenantId], queryFn: () => apiGetBillingInvoices(50, 0), enabled, retry: false })
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet, enabled, retry: false })

  if (!canManage) return null
  if (packs.isLoading || topups.isLoading || plans.isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />

  const rows: Row[] = [
    ...(packs.data ?? [])
      .filter((p) => p.status === "paid")
      .map<Row>((p) => ({
        key: `pack-${p.id}`,
        date: p.paid_at ?? p.created_at,
        title: p.items.map((c) => PACK_NAMES[c]).join(" + ") + (p.bundle ? " packs (bundle)" : p.items.length > 1 ? " packs" : " pack"),
        amount: formatMoney(p.total_paise),
        status: "paid",
        invoiceNumber: p.invoice_number,
        open: () => apiGetPackInvoice(p.id),
      })),
    ...(topups.data ?? [])
      .filter((t) => t.status === "paid" || !!t.paid_at)
      .map<Row>((t) => ({
        key: `topup-${t.id}`,
        date: t.paid_at ?? t.created_at,
        title: `Wallet credit ${formatMoney(t.amount_paise)}`,
        amount: formatMoney(t.total_paise),
        status: "paid",
        invoiceNumber: t.invoice_number,
        open: t.invoice_number ? () => apiGetTopupInvoice(t.id) : undefined,
      })),
    ...(plans.data ?? []).map<Row>((inv) => ({
      key: `plan-${inv.id}`,
      date: inv.issued_at,
      title: `Plan invoice #${inv.id.slice(0, 8)}`,
      amount: formatMoney(inv.amount_paise, inv.currency),
      status: inv.status,
      invoiceNumber: null,
      payInvoice: inv.status === "pending" ? { id: inv.id, amountPaise: inv.amount_paise, currency: inv.currency } : undefined,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  if (rows.length === 0) {
    return (
      <section className="rounded-2xl border border-border bg-card" aria-labelledby="invoices-heading">
        <h2 id="invoices-heading" className="sr-only">Invoices</h2>
        <EmptyNotice icon={FileText} title="No invoices yet" hint="Your GST tax invoice appears here after each payment." />
      </section>
    )
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]" aria-labelledby="invoices-heading">
      <h2 id="invoices-heading" className="border-b border-border px-5 py-4 text-[17px] font-semibold tracking-[-0.02em]">Invoices</h2>
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5">
            <div className="min-w-0 flex-1 basis-48">
              <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
              <p className="text-[12.5px] text-muted-foreground">{shortDate(row.date)}</p>
            </div>
            <span className="text-sm font-medium tabular-nums text-foreground">{row.amount}</span>
            <StatusBadge status={row.status} />
            <div className="flex w-44 justify-end">
              {row.payInvoice ? (
                <PayInvoiceButton
                  invoiceId={row.payInvoice.id}
                  amountPaise={row.payInvoice.amountPaise}
                  currency={row.payInvoice.currency}
                  dollarRate={wallet.data?.paypal_inr_per_usd ?? 0}
                />
              ) : row.open ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => showInvoice(row.open!)} aria-label={`Open invoice ${row.invoiceNumber ?? ""}`}>
                  <FileText className="mr-1.5 h-3.5 w-3.5" /> {row.invoiceNumber ?? "Invoice"}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
