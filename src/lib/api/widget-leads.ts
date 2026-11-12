import { apiClient } from "@/lib/api/client"
import type { LeadCallStatus, WidgetLead, WidgetLeadDetail, WidgetLeadSummary } from "@/lib/types/api"

export interface LeadFilters {
  call_status?: LeadCallStatus
  q?: string
}

function clean(filters: LeadFilters): Record<string, string> {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) as Record<string, string>
}

export async function apiListWidgetLeads(filters: LeadFilters = {}, limit = 100): Promise<WidgetLead[]> {
  return (await apiClient.get<WidgetLead[]>("/widget-leads", { params: { ...clean(filters), limit } })).data
}

export async function apiGetWidgetLead(id: string): Promise<WidgetLeadDetail> {
  return (await apiClient.get<WidgetLeadDetail>(`/widget-leads/${id}`)).data
}

export async function apiGetWidgetLeadSummary(days = 30): Promise<WidgetLeadSummary> {
  return (await apiClient.get<WidgetLeadSummary>("/widget-leads/summary", { params: { days } })).data
}

export async function apiCallWidgetLead(id: string): Promise<WidgetLeadDetail> {
  return (await apiClient.post<WidgetLeadDetail>(`/widget-leads/${id}/call`)).data
}

export async function apiExportWidgetLeads(filters: LeadFilters = {}): Promise<Blob> {
  return (await apiClient.get<Blob>("/widget-leads/export", { params: clean(filters), responseType: "blob" })).data
}
