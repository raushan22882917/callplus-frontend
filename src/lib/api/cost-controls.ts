import { apiClient } from "@/lib/api/client"
import type { CostAlert, CostBreakdown, CostControls, CostStatus } from "@/lib/types/api"

export async function apiGetCostControls(): Promise<CostControls> {
  return (await apiClient.get<CostControls>("/cost-controls")).data
}

/** A field set to null clears that limit; a field left out is unchanged. */
export async function apiUpdateCostControls(data: Partial<CostControls>): Promise<CostControls> {
  return (await apiClient.patch<CostControls>("/cost-controls", data)).data
}

export async function apiGetCostStatus(): Promise<CostStatus> {
  return (await apiClient.get<CostStatus>("/cost-controls/status")).data
}

export async function apiListCostAlerts(limit = 20): Promise<CostAlert[]> {
  return (await apiClient.get<CostAlert[]>("/cost-controls/alerts", { params: { limit } })).data
}

export async function apiGetCostBreakdown(month?: string): Promise<CostBreakdown> {
  return (await apiClient.get<CostBreakdown>("/cost-controls/breakdown", { params: month ? { month } : {} })).data
}
