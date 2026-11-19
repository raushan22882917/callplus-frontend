import { apiClient } from "@/lib/api/client"

/** What the provider itself said just now. "unknown" means we could not ask: never shown as connected, never as broken. */
export type HealthState = "working" | "failed" | "unknown"

export interface HealthResult {
  /** "exotel", "whatsapp", "oauth:google" ... */
  id: string
  state: HealthState
  message: string
  checked_at: string
}
export interface ConnectionHealth {
  checked_at: string
  cached: boolean
  results: HealthResult[]
}

export const apiGetConnectionHealth = async (force = false) =>
  (await apiClient.get<ConnectionHealth>("/integrations/health", { params: force ? { force: true } : {} })).data
