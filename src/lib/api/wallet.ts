import { apiClient } from "@/lib/api/client"

export interface RateTier {
  from_paise: number
  to_paise: number
  inbound_paise: number
  outbound_paise: number
}
export interface BillingProfile {
  billing_name: string | null
  gstin: string | null
  state_code: string | null
}
export interface PriceRow {
  id: string
  label: string
  paise: number
  unit: "minute" | "message"
  carrier_paise?: number
}
export interface PriceCard {
  credit_paise: number
  india: PriceRow[]
  international: PriceRow[]
  messages: PriceRow[]
}
export interface WalletSummary {
  balance_paise: number
  /** 1 credit = ₹1. */
  credits?: number
  low: boolean
  active: boolean
  inbound_rate_paise: number
  outbound_rate_paise: number
  price_card?: PriceCard
  /** Browser calls and calls on the workspace's own Exotel number. */
  own_line_paise?: number
  minutes_left_inbound: number
  minutes_left_outbound: number
  whatsapp_message_paise: number
  sms_paise: number
  gst_percent: number
  min_topup_paise: number
  max_topup_paise: number
  rate_table: RateTier[]
  can_topup: boolean
  cannot_topup_reason: string | null
  billing_profile: BillingProfile
  /** Which services this workspace has turned on. A missing key means on. */
  services?: {
    calls: boolean
    whatsapp: boolean
    sms: boolean
    email: boolean
  }
  /** PayPal can take a top-up. The charge is in US dollars. */
  paypal_enabled?: boolean
  /** Rupees per US dollar used when PayPal charges a rupee total. */
  paypal_inr_per_usd?: number
}
export interface WalletTransaction {
  id: string
  kind: "topup" | "call" | "message" | "adjustment" | "refund"
  amount_paise: number
  balance_after_paise: number
  description: string
  created_at: string
}
export interface WalletTopup {
  id: string
  status: string
  provider?: string
  amount_paise: number
  total_paise: number
  /** US cents PayPal collected. Empty when the top-up was paid in rupees. */
  charged_cents?: number | null
  fx_inr_per_usd?: number | null
  invoice_number: string | null
  inbound_rate_paise: number
  outbound_rate_paise: number
  paid_at: string | null
  created_at: string
}
export interface TopupOrder {
  topup_id: string
  order_id: string
  key_id: string | null
  amount_paise: number
  credit_paise: number
  gst_paise: number
  inbound_rate_paise: number
  outbound_rate_paise: number
  currency: string
  provider?: string
  approve_url?: string | null
  client_id?: string | null
  /** Dollar amount PayPal charges. The wallet still credits rupees. */
  paypal_amount?: string | null
  paypal_currency?: string | null
}

export interface ServiceUsage {
  id: string
  label: string
  unit: "minute" | "message"
  paise: number
  units: number
}
export interface WalletUsage {
  period_start: string
  total_paise: number
  services: ServiceUsage[]
}

export const apiGetWallet = async () => (await apiClient.get<WalletSummary>("/wallet")).data
export const apiGetWalletUsage = async () => (await apiClient.get<WalletUsage>("/wallet/usage")).data
export const apiSaveBillingProfile = async (data: { billing_name: string; gstin?: string | null }) =>
  (await apiClient.put<WalletSummary>("/wallet/billing-profile", data)).data
export const apiSaveServices = async (services: NonNullable<WalletSummary["services"]>) =>
  (await apiClient.put<WalletSummary>("/wallet/services", services)).data
export const apiCreateTopup = async (amountRupees: number, provider: "razorpay" | "paypal" = "razorpay") =>
  (await apiClient.post<TopupOrder>("/wallet/topups", { amount_rupees: amountRupees, provider })).data
export const apiVerifyTopup = async (topupId: string, paymentId: string, signature: string) =>
  (await apiClient.post<WalletSummary>(`/wallet/topups/${topupId}/verify`, { payment_id: paymentId, signature })).data
export const apiCaptureTopup = async (topupId: string) =>
  (await apiClient.post<WalletSummary>(`/wallet/topups/${topupId}/capture`)).data
export const apiCapturePayPalOrder = async (orderId: string) =>
  (await apiClient.post<WalletSummary>("/wallet/paypal/capture", { order_id: orderId })).data
export const apiListWalletTransactions = async (limit = 30) =>
  (await apiClient.get<WalletTransaction[]>("/wallet/transactions", { params: { limit } })).data
export const apiListWalletTopups = async () => (await apiClient.get<WalletTopup[]>("/wallet/topups")).data
export const apiGetTopupInvoice = async (topupId: string) =>
  (await apiClient.get<string>(`/wallet/topups/${topupId}/invoice`, { responseType: "text" })).data

/** Rate (paise per minute) earned by a top-up of this many rupees, from the server's table. */
export function rateFor(table: RateTier[], rupees: number): RateTier | undefined {
  const paise = rupees * 100
  return [...table].reverse().find((t) => paise >= t.from_paise) ?? table[0]
}

/** GST on top of the amount, in paise. */
export const gstOn = (rupees: number, percent: number) => Math.round((rupees * 100 * percent) / 100)
