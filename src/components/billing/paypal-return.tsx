"use client"

import { useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiConfirmInvoicePayPal } from "@/lib/api/endpoints"
import { apiCapturePackPayPal } from "@/lib/api/packs"
import { apiCapturePayPalOrder } from "@/lib/api/wallet"
import { formatMoney } from "@/lib/utils"

/** PayPal redirects here after the buyer approves. The order id is the `token` query. */
export function PayPalReturn() {
  const params = useSearchParams()
  const router = useRouter()
  const qc = useQueryClient()
  const started = useRef(false)

  useEffect(() => {
    const kind = params.get("paypal")
    if (!kind || started.current) return
    started.current = true
    const token = params.get("token")
    const done = () => router.replace("/billing")

    if (kind === "cancel") {
      toast.message("Payment cancelled")
      done()
      return
    }

    if (kind === "topup" && token) {
      apiCapturePayPalOrder(token)
        .then((wallet) => {
          toast.success("Wallet topped up", { description: `Balance ${formatMoney(wallet.balance_paise)}` })
          qc.invalidateQueries({ queryKey: ["wallet"] })
          qc.invalidateQueries({ queryKey: ["wallet-transactions"] })
          qc.invalidateQueries({ queryKey: ["wallet-topups"] })
          qc.invalidateQueries({ queryKey: ["billing-entitlements"] })
        })
        .catch((error) => toast.error("PayPal payment was not captured", { description: getApiErrorMessage(error) }))
        .finally(done)
      return
    }

    if (kind === "packs" && token) {
      apiCapturePackPayPal(token)
        .then((result) => {
          toast.success("Pack active", { description: result.invoice_number ? `Invoice ${result.invoice_number}` : undefined })
          qc.invalidateQueries({ queryKey: ["my-packs"] })
          qc.invalidateQueries({ queryKey: ["pack-purchases"] })
          qc.invalidateQueries({ queryKey: ["billing-entitlements"] })
        })
        .catch((error) => toast.error("PayPal payment was not captured", { description: getApiErrorMessage(error) }))
        .finally(done)
      return
    }

    const invoice = params.get("invoice")
    if (kind === "invoice" && token && invoice) {
      apiConfirmInvoicePayPal(invoice, token)
        .then(() => {
          toast.success("Invoice paid")
          qc.invalidateQueries({ queryKey: ["billing-invoices"] })
        })
        .catch((error) => toast.error("PayPal did not finish", { description: getApiErrorMessage(error) }))
        .finally(done)
      return
    }

    done()
  }, [params, qc, router])

  return null
}
