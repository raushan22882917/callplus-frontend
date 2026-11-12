import { apiClient } from "@/lib/api/client"
import type { Customer } from "@/lib/types/api"

export interface EmailCampaignStat {
  id: string
  name: string
  status: string
  scheduled_at: string | null
  created_at: string
  sent: number
  failed: number
  pending: number
}

export interface EmailOverview {
  campaigns_by_status: Record<string, number>
  contacts_by_status: Record<string, number>
  customers_with_email: number
  customers_total: number
  daily_sends: { day: string; count: number }[]
  campaigns: EmailCampaignStat[]
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  body: string
}

export async function apiGetEmailOverview(): Promise<EmailOverview> {
  return (await apiClient.get<EmailOverview>("/email/overview")).data
}

export async function apiListEmailTemplates(): Promise<EmailTemplate[]> {
  return (await apiClient.get<EmailTemplate[]>("/email-templates")).data
}

export async function apiCreateEmailTemplate(data: { name: string; subject: string; body: string }): Promise<EmailTemplate> {
  return (await apiClient.post<EmailTemplate>("/email-templates", data)).data
}

export async function apiDeleteEmailTemplate(id: string): Promise<void> {
  await apiClient.delete(`/email-templates/${id}`)
}

export async function apiGetEmailContacts(): Promise<Customer[]> {
  return (await apiClient.get<Customer[]>("/customers", { params: { has_email: true, limit: 200 } })).data
}
