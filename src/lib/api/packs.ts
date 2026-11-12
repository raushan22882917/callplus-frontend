import { apiClient } from "@/lib/api/client"

export type PackCode = "call" | "whatsapp" | "email_sms"

export interface PackInfo {
  code: PackCode
  name: string
  blurb: string
  allowances: Record<string, number>
  price_paise: number
  gst_paise: number
  total_paise: number
}
export interface PackBundle {
  items: PackCode[]
  name: string
  discount_percent: number
  list_price_paise: number
  discount_paise: number
  price_paise: number
  gst_paise: number
  total_paise: number
}
export interface PackCatalogue {
  packs: PackInfo[]
  bundle: PackBundle
  period_days: number
  gst_percent: number
  can_buy: boolean
  why_not: string | null
}
/** What a choice costs, worked out by the server with the same rules the order uses. */
export interface PackQuote {
  items: PackCode[]
  bundle: boolean
  list_price_paise: number
  discount_paise: number
  price_paise: number
  gst_paise: number
  total_paise: number
  gst_percent: number
  period_days: number
}
export interface PackMeter {
  key: string
  label: string
  unit: string
  used: number
  limit: number | null
  remaining: number | null
  percent: number | null
  period: string
  pack?: PackCode
  expires_at?: string | null
}
export interface MyPacks {
  on_packs: boolean
  held: Partial<Record<PackCode, { expires_at: string; started_at: string }>>
  meters: PackMeter[]
  why_not: string | null
}
export interface PackPurchase {
  id: string
  status: string
  provider: string
  items: PackCode[]
  bundle: boolean
  amount_paise: number
  discount_paise: number
  total_paise: number
  invoice_number: string | null
  paid_at: string | null
  created_at: string
}
export interface PackOrder {
  purchase_id: string
  provider: "razorpay" | "paypal"
  order_id: string
  key_id: string | null
  client_id: string | null
  approve_url: string | null
  items: PackCode[]
  bundle: boolean
  list_price_paise: number
  discount_paise: number
  price_paise: number
  gst_paise: number
  amount_paise: number
  currency: string
  paypal_amount: string | null
  paypal_currency: string | null
}
export interface PackApplied {
  status: string
  invoice_number: string | null
  held: Partial<Record<PackCode, { expires_at: string }>>
}

export const PACK_ORDER: PackCode[] = ["call", "whatsapp", "email_sms"]

export const apiGetPackCatalogue = async () => (await apiClient.get<PackCatalogue>("/packs/catalogue")).data
export const apiGetPackQuote = async (items: PackCode[], stateCode?: string | null) =>
  (
    await apiClient.get<PackQuote>("/packs/quote", {
      params: { items, ...(stateCode ? { state_code: stateCode } : {}) },
      paramsSerializer: { indexes: null },
    })
  ).data
export const apiGetMyPacks = async () => (await apiClient.get<MyPacks>("/packs")).data
export const apiCreatePackPurchase = async (data: {
  items: PackCode[]
  provider: "razorpay" | "paypal"
  billing_name?: string
  gstin?: string | null
}) => (await apiClient.post<PackOrder>("/packs/purchases", data)).data
export const apiVerifyPackPurchase = async (id: string, paymentId: string, signature: string) =>
  (await apiClient.post<PackApplied>(`/packs/purchases/${id}/verify`, { payment_id: paymentId, signature })).data
export const apiCapturePackPayPal = async (orderId: string) =>
  (await apiClient.post<PackApplied>("/packs/paypal/capture", { order_id: orderId })).data
export const apiListPackPurchases = async () => (await apiClient.get<PackPurchase[]>("/packs/purchases")).data
export const apiGetPackInvoice = async (id: string) =>
  (await apiClient.get<string>(`/packs/purchases/${id}/invoice`, { responseType: "text" })).data

/** Whether choosing exactly these packs is the all-three bundle. */
export const isBundle = (items: PackCode[]) => PACK_ORDER.every((code) => items.includes(code))

/** A pack's allowance in plain words, for a card. */
export function allowanceText(code: PackCode, allowances: Record<string, number>): string[] {
  const n = (value: number | undefined) => (value ?? 0).toLocaleString("en-IN")
  if (code === "call") return [`${n(allowances.ai_minutes)} AI call minutes`]
  if (code === "whatsapp") return [`${n(allowances.whatsapp_messages)} WhatsApp messages`]
  return [`${n(allowances.email_messages)} emails`, `${n(allowances.sms_messages)} SMS segments`]
}
