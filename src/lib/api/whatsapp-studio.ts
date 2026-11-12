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
