import { apiClient } from "@/lib/api/client"
import type { CsatSettings, CsatSummary, CsatSurvey } from "@/lib/types/api"

export async function apiGetCsatSettings(): Promise<CsatSettings> {
  return (await apiClient.get<CsatSettings>("/csat/settings")).data
}

export async function apiUpdateCsatSettings(data: Partial<CsatSettings>): Promise<CsatSettings> {
  return (await apiClient.patch<CsatSettings>("/csat/settings", data)).data
}

export async function apiGetCsatSummary(days = 30): Promise<CsatSummary> {
  return (await apiClient.get<CsatSummary>("/csat/summary", { params: { days } })).data
}

export async function apiListCsatSurveys(params: { status?: string; limit?: number } = {}): Promise<CsatSurvey[]> {
  return (await apiClient.get<CsatSurvey[]>("/csat/surveys", { params })).data
}
