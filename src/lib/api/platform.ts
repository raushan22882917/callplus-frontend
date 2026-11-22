import { apiClient } from "@/lib/api/client"
import type { LoginResponse } from "@/lib/types/api"

// ---------- 2FA / security ----------

export interface TwoFactorStatus {
  enabled: boolean
  pending_enrollment: boolean
  recovery_codes_remaining: number
}
export interface TwoFactorEnroll {
  secret: string
  otpauth_uri: string
}
export interface SecuritySettings {
  ip_allowlist: string[]
  mask_pii: boolean
  mask_phone_non_admin: boolean
  your_ip: string | null
}
export interface Retention {
  enabled: boolean
  transcript_days: number | null
  recording_days: number | null
  lead_days: number | null
  last_purged_at: string | null
  last_purge_summary: Record<string, number>
}

export type PlatformLoginResponse = LoginResponse & { requires_2fa?: boolean }

/** Login that also carries a 2FA code (the shared apiLogin has no such field). */
export async function platformLogin(data: {
  email: string
  password: string
  tenant_slug?: string | null
  totp_code?: string | null
}): Promise<PlatformLoginResponse> {
  const res = await apiClient.post<PlatformLoginResponse>("/auth/login", data)
  return res.data
}

export const apiTwoFactorStatus = async () =>
  (await apiClient.get<TwoFactorStatus>("/platform/security/2fa")).data
export const apiTwoFactorEnroll = async () =>
  (await apiClient.post<TwoFactorEnroll>("/platform/security/2fa/enroll")).data
export const apiTwoFactorVerify = async (code: string) =>
  (await apiClient.post<{ enabled: boolean; recovery_codes: string[] }>("/platform/security/2fa/verify", { code })).data
export const apiTwoFactorDisable = async (password: string, code: string) =>
  (await apiClient.post<TwoFactorStatus>("/platform/security/2fa/disable", { password, code })).data
export const apiTwoFactorRecoveryCodes = async (code: string) =>
  (await apiClient.post<{ enabled: boolean; recovery_codes: string[] }>("/platform/security/2fa/recovery-codes", { code })).data

export const apiGetSecuritySettings = async () =>
  (await apiClient.get<SecuritySettings>("/platform/security/settings")).data
export const apiUpdateSecuritySettings = async (data: Partial<Omit<SecuritySettings, "your_ip">>) =>
  (await apiClient.put<SecuritySettings>("/platform/security/settings", data)).data

export const apiGetRetention = async () =>
  (await apiClient.get<Retention>("/platform/security/retention")).data
export const apiUpdateRetention = async (data: {
  enabled: boolean
  transcript_days: number | null
  recording_days: number | null
  lead_days: number | null
}) => (await apiClient.put<Retention>("/platform/security/retention", data)).data
export const apiRunRetention = async () =>
  (await apiClient.post<{ transcripts_deleted: number; recordings_cleared: number; recordings_failed: number; leads_deleted: number }>("/platform/security/retention/purge")).data

export async function apiExportCustomerData(customerId: string): Promise<Blob> {
  const res = await apiClient.post("/platform/data/export", { customer_id: customerId }, { responseType: "blob" })
  return res.data as Blob
}
export const apiEraseCustomer = async (customerId: string) =>
  (await apiClient.delete<{ customer_id: string; deleted: Record<string, number> }>(`/platform/data/customers/${customerId}`)).data

// ---------- usage / pricing ----------

export type UsageMetric = "ai_minutes" | "human_minutes" | "whatsapp_messages" | "storage_bytes" | "sms"
export const USAGE_METRICS: { value: UsageMetric; label: string; unit: string }[] = [
  { value: "ai_minutes", label: "AI call minutes", unit: "min" },
  { value: "human_minutes", label: "Human call minutes", unit: "min" },
  { value: "whatsapp_messages", label: "WhatsApp messages (outbound)", unit: "msg" },
  { value: "storage_bytes", label: "Storage (per GB)", unit: "GB" },
  { value: "sms", label: "SMS", unit: "sms" },
]
export interface UsageLine {
  metric: UsageMetric
  label: string
  unit: string
  quantity: number
  rate: number
  amount: number
  limit: number | null
  over_limit: boolean
}
export interface UsageSummary {
  month: string
  currency: string
  plan_id: string | null
  plan_name: string | null
  base_fee: number
  lines: UsageLine[]
  estimated_total: number
  rates_source: "pricing_plan" | "defaults"
}
export interface PricingPlan {
  id: string
  name: string
  currency: string
  is_active: boolean
  rates: Partial<Record<UsageMetric, number>>
  limits: Partial<Record<UsageMetric, number>>
  base_fee: number
  created_at: string
}
export interface PricingPlanInput {
  name: string
  currency: string
  rates: Partial<Record<UsageMetric, number>>
  limits: Partial<Record<UsageMetric, number>>
  base_fee: number
  is_active: boolean
}
export interface UsageEvent {
  id: string
  metric: UsageMetric
  quantity: number
  occurred_at: string
  extra: Record<string, unknown>
}

export const apiGetUsageSummary = async (month?: string) =>
  (await apiClient.get<UsageSummary>("/platform/usage", { params: month ? { month } : {} })).data
export const apiListUsageEvents = async () =>
  (await apiClient.get<UsageEvent[]>("/platform/usage/events", { params: { limit: 25 } })).data
export const apiRecordUsageEvent = async (metric: UsageMetric, quantity: number) =>
  (await apiClient.post<UsageEvent>("/platform/usage/events", { metric, quantity })).data
export const apiListPricingPlans = async () =>
  (await apiClient.get<PricingPlan[]>("/platform/pricing-plans")).data
export const apiCreatePricingPlan = async (data: PricingPlanInput) =>
  (await apiClient.post<PricingPlan>("/platform/pricing-plans", data)).data
export const apiUpdatePricingPlan = async (id: string, data: Partial<PricingPlanInput>) =>
  (await apiClient.patch<PricingPlan>(`/platform/pricing-plans/${id}`, data)).data
export const apiDeletePricingPlan = async (id: string) => {
  await apiClient.delete(`/platform/pricing-plans/${id}`)
}

// ---------- super admin ----------

export interface AdminTenantRow {
  id: string
  name: string
  slug: string
  status: string
  plan_tier?: string
  created_at: string
  users: number
  phone_numbers: number
  calls_month: number
  usage_cost_month: number
  currency: string
}
export interface AdminTenantDetail extends AdminTenantRow {
  user_list: { id: string; email: string; full_name: string; is_active: boolean; role: string }[]
  number_list: { id: string; e164_number: string; provider: string }[]
  usage: UsageSummary
  plan_overrides?: Record<string, number | boolean>
}
export interface AdminHealth {
  version: string
  environment: string
  database: { ok: boolean; latency_ms?: number; error?: string }
  redis: { ok: boolean; latency_ms?: number; error?: string }
  celery: { ok: boolean; workers: string[]; error?: string }
}

export const apiAdminMe = async () =>
  (await apiClient.get<{ is_platform_admin: boolean; claim_open?: boolean }>("/platform/admin/me")).data
/** Only works while nobody is a platform admin yet. */
export const apiAdminClaim = async () =>
  (await apiClient.post<{ is_platform_admin: boolean }>("/platform/admin/claim")).data

export interface SetupItem {
  key: string
  label: string
  enables: string
  needs: string[]
  ready: boolean
}
export const apiAdminSetupStatus = async () =>
  (await apiClient.get<{ items: SetupItem[]; ready: number; total: number }>("/platform/admin/setup-status")).data

export const PLAN_TIERS = ["free", "payg", "starter", "growth", "scale", "enterprise"] as const
export const apiAdminSetPlan = async (
  id: string,
  data: { tier: string; overrides: Record<string, number | boolean>; reason?: string },
) => (await apiClient.put<AdminTenantRow>(`/platform/admin/tenants/${id}/plan`, data)).data

export const apiAdminListTenants = async (params: { q?: string; status?: string }) =>
  (await apiClient.get<AdminTenantRow[]>("/platform/admin/tenants", { params })).data
export const apiAdminTenantDetail = async (id: string) =>
  (await apiClient.get<AdminTenantDetail>(`/platform/admin/tenants/${id}`)).data
export const apiAdminSetTenantStatus = async (id: string, action: "suspend" | "activate", reason?: string) =>
  (await apiClient.post<AdminTenantRow>(`/platform/admin/tenants/${id}/${action}`, { reason: reason || null })).data
export const apiAdminHealth = async () =>
  (await apiClient.get<AdminHealth>("/platform/admin/health")).data

// ---------- super admin: phone numbers ----------

/** One number on the platform's own Exotel account, and the business that has it, if any. */
export interface AdminPlatformNumber {
  e164: string
  assigned: boolean
  tenant_id: string | null
  tenant_name: string | null
  phone_number_id: string | null
}
export interface AdminExotelSetup {
  configured: boolean
  /** Names of the settings that still need a value. */
  missing: string[]
  stream_url: string | null
  setup_steps: string[]
  numbers: AdminPlatformNumber[]
  /** Set when Exotel could not be reached. */
  error: string | null
}
export type AdminNumberRequestFilter = "pending" | "assigned" | "declined" | "cancelled" | "all"
export interface AdminNumberRequest {
  id: string
  tenant_id: string
  tenant_name: string
  tenant_slug: string
  plan_tier: string | null
  requested_by_email: string | null
  note: string | null
  status: string
  admin_note: string | null
  phone_number: string | null
  created_at: string
  resolved_at: string | null
}

export const apiAdminExotel = async () =>
  (await apiClient.get<AdminExotelSetup>("/platform/admin/exotel")).data
export const apiAdminListNumberRequests = async (status: AdminNumberRequestFilter = "pending") =>
  (await apiClient.get<AdminNumberRequest[]>("/platform/admin/number-requests", { params: { status } })).data
export const apiAdminAssignNumberRequest = async (id: string, data: { e164: string; ai_agent_id: string | null }) =>
  (await apiClient.post<AdminNumberRequest>(`/platform/admin/number-requests/${id}/assign`, data)).data
export const apiAdminDeclineNumberRequest = async (id: string, admin_note: string | null) =>
  (await apiClient.post<AdminNumberRequest>(`/platform/admin/number-requests/${id}/decline`, { admin_note })).data
export const apiAdminAssignNumber = async (tenantId: string, data: { e164: string; ai_agent_id: string | null }) =>
  (await apiClient.post(`/platform/admin/tenants/${tenantId}/numbers`, data)).data
export const apiAdminUnassignNumber = async (phoneNumberId: string) => {
  await apiClient.delete(`/platform/admin/numbers/${phoneNumberId}`)
}

// ---------- integrations hub ----------

export interface ConnectorField {
  key: string
  label: string
  secret: boolean
  required: boolean
  placeholder: string | null
}
export interface ConnectorCatalogEntry {
  type: string
  label: string
  category: string
  description: string
  supported: boolean
  unsupported_reason: string | null
  /** Set when the type is connected through OAuth (see src/lib/api/oauth.ts). */
  oauth_provider: string | null
  fields: ConnectorField[]
  default_events: string[]
}
export interface Connector {
  id: string
  type: string
  name: string
  enabled: boolean
  events: string[]
  config: Record<string, string>
  last_test_at: string | null
  last_test_ok: boolean | null
  last_error: string | null
  created_at: string
}

export const CONNECTOR_EVENTS = [
  "call.started",
  "call.ended",
  "call.transcript_ready",
  "ticket.created",
  "message.received",
  "campaign.completed",
]

export const apiConnectorCatalog = async () =>
  (await apiClient.get<ConnectorCatalogEntry[]>("/platform/connectors/catalog")).data
export const apiListConnectors = async () =>
  (await apiClient.get<Connector[]>("/platform/connectors")).data
export const apiCreateConnector = async (data: {
  type: string
  name: string
  config: Record<string, string>
  events: string[]
  enabled: boolean
}) => (await apiClient.post<Connector>("/platform/connectors", data)).data
export const apiUpdateConnector = async (
  id: string,
  data: { name?: string; config?: Record<string, string>; events?: string[]; enabled?: boolean }
) => (await apiClient.patch<Connector>(`/platform/connectors/${id}`, data)).data
export const apiDeleteConnector = async (id: string) => {
  await apiClient.delete(`/platform/connectors/${id}`)
}
export const apiTestConnector = async (id: string) =>
  (await apiClient.post<{ ok: boolean; detail: string }>(`/platform/connectors/${id}/test`)).data
