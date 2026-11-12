import { apiClient } from "@/lib/api/client"
import type { ApiKey, ApiKeyCreated, AuditFilters, AuditLog, UserSession } from "@/lib/types/api"

// --- Signed-in sessions ---

export async function apiListSessions(): Promise<UserSession[]> {
  return (await apiClient.get<UserSession[]>("/auth/sessions")).data
}

export async function apiRevokeSession(id: string): Promise<void> {
  await apiClient.delete(`/auth/sessions/${id}`)
}

export async function apiRevokeOtherSessions(): Promise<{ revoked: number }> {
  return (await apiClient.post<{ revoked: number }>("/auth/sessions/revoke-others")).data
}

/** Ends this browser's session on the server. Failing is fine: the caller signs out locally anyway. */
export async function apiLogout(): Promise<void> {
  await apiClient.post("/auth/logout")
}

// --- API keys ---

export async function apiUpdateApiKey(
  id: string,
  data: { name?: string; allowed_ips?: string[]; expires_at?: string | null },
): Promise<ApiKey> {
  return (await apiClient.patch<ApiKey>(`/developer/api-keys/${id}`, data)).data
}

/** The old key keeps working for `graceHours` (0 = revoked at once). */
export async function apiRotateApiKey(id: string, graceHours: number): Promise<ApiKeyCreated> {
  return (await apiClient.post<ApiKeyCreated>(`/developer/api-keys/${id}/rotate`, { grace_hours: graceHours })).data
}

// --- Audit log ---

function cleanFilters(filters: AuditFilters): Record<string, string> {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) as Record<string, string>
}

export async function apiListAuditLogs(filters: AuditFilters, limit = 100): Promise<AuditLog[]> {
  return (await apiClient.get<AuditLog[]>("/audit-logs", { params: { ...cleanFilters(filters), limit } })).data
}

export async function apiExportAuditLogs(filters: AuditFilters): Promise<Blob> {
  return (await apiClient.get<Blob>("/audit-logs/export", { params: cleanFilters(filters), responseType: "blob" })).data
}
