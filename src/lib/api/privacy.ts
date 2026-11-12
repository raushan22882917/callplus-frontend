import { apiClient } from "@/lib/api/client"

export interface PrivacyProfile {
  legal_name: string | null
  officer_name: string | null
  officer_title: string
  officer_email: string | null
  officer_phone: string | null
  address: string | null
  purposes: string[]
  retention_summary: string
  extra_notice: string | null
  notice_version: number
  call_disclosure_enabled: boolean
  call_disclosure_text: string
  request_sla_days: number
  /** Marketing email goes only to people with a granted marketing consent on record. */
  email_marketing_requires_consent: boolean
  notice_lines: string[]
  public_url: string
}
export type PrivacyProfileInput = Omit<PrivacyProfile, "notice_version" | "notice_lines" | "public_url">

export interface ChecklistItem {
  key: string
  label: string
  ok: boolean
  hint: string
  href: string
}
export interface Checklist {
  items: ChecklistItem[]
  score: number
  total: number
}

export type RequestKind = "access" | "correction" | "erasure" | "withdraw_consent" | "grievance" | "nominee"
export type RequestState = "open" | "due_soon" | "overdue" | "done"
export interface PrivacyRequest {
  id: string
  reference: string
  kind: RequestKind
  status: "received" | "verifying" | "in_progress" | "completed" | "rejected"
  subject_name: string
  subject_email: string | null
  subject_phone: string | null
  details: string | null
  customer_id: string | null
  verified_at: string | null
  due_at: string
  completed_at: string | null
  resolution: string | null
  created_at: string
  state: RequestState
}

export type BreachState = "report_due" | "overdue" | "reported" | "closed"
export interface Breach {
  id: string
  title: string
  description: string
  discovered_at: string
  occurred_at: string | null
  data_categories: string[]
  approx_people: number | null
  likely_impact: string | null
  mitigation: string | null
  status: string
  report_due_at: string
  board_notified_at: string | null
  board_reference: string | null
  principals_notified_at: string | null
  principals_notified_how: string | null
  closed_at: string | null
  state: BreachState
}
export interface BreachInput {
  title: string
  description: string
  discovered_at?: string | null
  data_categories: string[]
  approx_people?: number | null
  likely_impact?: string | null
  mitigation?: string | null
}
export interface BreachDraft {
  to_people: string
  to_board: Record<string, unknown>
}

export interface PublicNotice {
  business: string
  version: number
  lines: string[]
  purposes: string[]
  retention: string
  officer: { name: string | null; title: string; email: string | null; phone: string | null }
  address: string | null
  sla_days: number
}
export interface RequestStatusResult {
  reference: string
  kind: RequestKind
  status: PrivacyRequest["status"]
  due_at: string
  completed_at: string | null
  resolution: string | null
}

export const REQUEST_KIND_LABELS: Record<RequestKind, string> = {
  access: "See my data",
  correction: "Correct my data",
  erasure: "Delete my data",
  withdraw_consent: "Withdraw my consent",
  grievance: "Make a complaint",
  nominee: "Nominate someone to act for me",
}

// ---- staff
export const apiGetPrivacyProfile = async () => (await apiClient.get<PrivacyProfile>("/privacy/profile")).data
export const apiUpdatePrivacyProfile = async (data: PrivacyProfileInput) =>
  (await apiClient.put<PrivacyProfile>("/privacy/profile", data)).data
export const apiGetPrivacyChecklist = async () => (await apiClient.get<Checklist>("/privacy/checklist")).data
export const apiConsentSummary = async () =>
  (await apiClient.get<Record<string, { granted: number; withdrawn: number }>>("/privacy/consents/summary")).data
export const apiWithdrawConsent = async (data: { phone?: string; email?: string }) =>
  (await apiClient.post<{ consents_withdrawn: number; numbers_blocked: number }>("/privacy/consents/withdraw", data)).data

export const apiListPrivacyRequests = async (openOnly = false) =>
  (await apiClient.get<PrivacyRequest[]>("/privacy/requests", { params: { open_only: openOnly } })).data
export const apiLogPrivacyRequest = async (data: {
  kind: RequestKind
  name: string
  email?: string
  phone?: string
  details?: string
}) => (await apiClient.post<PrivacyRequest>("/privacy/requests", data)).data
export const apiVerifyPrivacyRequest = async (id: string) =>
  (await apiClient.post<PrivacyRequest>(`/privacy/requests/${id}/verify`)).data
export const apiFulfilPrivacyRequest = async (id: string, resolution?: string) =>
  (await apiClient.post<PrivacyRequest>(`/privacy/requests/${id}/fulfil`, resolution ? { resolution } : undefined)).data
export const apiRejectPrivacyRequest = async (id: string, resolution: string) =>
  (await apiClient.post<PrivacyRequest>(`/privacy/requests/${id}/reject`, { resolution })).data
export const apiExportPrivacyRequest = async (id: string) =>
  (await apiClient.get<Blob>(`/privacy/requests/${id}/export`, { responseType: "blob" })).data

export const apiListBreaches = async () => (await apiClient.get<Breach[]>("/privacy/breaches")).data
export const apiLogBreach = async (data: BreachInput) => (await apiClient.post<Breach>("/privacy/breaches", data)).data
export const apiUpdateBreach = async (
  id: string,
  data: Partial<{
    likely_impact: string
    mitigation: string
    board_notified: boolean
    board_reference: string
    principals_notified: boolean
    principals_notified_how: string
    closed: boolean
  }>,
) => (await apiClient.patch<Breach>(`/privacy/breaches/${id}`, data)).data
export const apiBreachDraft = async (id: string) => (await apiClient.get<BreachDraft>(`/privacy/breaches/${id}/draft`)).data

// ---- public (no sign-in)
export const apiPublicNotice = async (slug: string) =>
  (await apiClient.get<PublicNotice>(`/privacy/public/${encodeURIComponent(slug)}/notice`)).data
export const apiPublicRequest = async (
  slug: string,
  data: { kind: RequestKind; name: string; email?: string; phone?: string; details?: string; website?: string },
) => (await apiClient.post<{ reference: string; due_at: string | null }>(`/privacy/public/${encodeURIComponent(slug)}/requests`, data)).data
export const apiPublicRequestStatus = async (slug: string, reference: string, contact: string) =>
  (await apiClient.post<RequestStatusResult>(`/privacy/public/${encodeURIComponent(slug)}/requests/status`, { reference, contact })).data
export const apiPublicWithdraw = async (slug: string, data: { phone?: string; email?: string }) =>
  (await apiClient.post<{ ok: boolean }>(`/privacy/public/${encodeURIComponent(slug)}/withdraw`, data)).data
