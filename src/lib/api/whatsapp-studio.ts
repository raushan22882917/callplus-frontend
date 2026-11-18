import { apiClient } from "@/lib/api/client"
import type { Customer } from "@/lib/types/api"

export interface WhatsAppOverview {
  conversations: number
  messages_sent: number
  replies: number
  customers_with_phone: number
  new_leads: number
  qualified_leads: number
  won_inr: number
  appointments: number
  automations: number
  numbers: number
  delivery: Record<string, number>
  contacts_by_status: Record<string, number>
  daily: { day: string; sent: number; replies: number }[]
  threads: { conversation_id: string; customer_name: string | null; text: string; at: string; direction: string }[]
  campaigns: {
    id: string
    name: string
    status: string
    scheduled_at: string | null
    created_at: string
    sent: number
    failed: number
    pending: number
  }[]
}

export async function apiGetWhatsAppOverview(): Promise<WhatsAppOverview> {
  return (await apiClient.get<WhatsAppOverview>("/whatsapp/overview")).data
}

export async function apiGetWhatsAppContacts(): Promise<Customer[]> {
  return (await apiClient.get<Customer[]>("/customers", { params: { has_phone: true, limit: 200 } })).data
}

export interface WhatsAppOptIns {
  total: number
  recent: { phone: string; name: string | null; source: string; granted_at: string }[]
}

export interface OptInResult {
  recorded: number
  skipped: { phone: string; reason: string }[]
}

export async function apiGetWhatsAppOptIns(): Promise<WhatsAppOptIns> {
  return (await apiClient.get<WhatsAppOptIns>("/whatsapp/consents")).data
}

export async function apiRecordWhatsAppOptIns(
  people: { phone: string; name?: string | null }[],
  how: "staff" | "form" | "import",
): Promise<OptInResult> {
  return (await apiClient.post<OptInResult>("/whatsapp/consents", { people, how })).data
}

/** One person per line: "+91 98765 43210" or "+91 98765 43210, Asha". Commas, tabs and semicolons all separate. */
export function parseOptInLines(text: string): { phone: string; name: string | null }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [phone, ...rest] = line.split(/[,;\t]/)
      const name = rest.join(" ").trim()
      return { phone: phone.trim(), name: name || null }
    })
    .filter((person) => person.phone.length > 0)
}
