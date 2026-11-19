import { apiClient } from "@/lib/api/client"

const BASE = "/telephony_plus"

// ---------- types ----------

export interface DndEntry {
  id: string
  e164_number: string
  source: string
  note: string | null
  created_at: string
}

export interface DndCheck {
  allowed: boolean
  reason: string | null
}

export type DialerMode = "preview" | "progressive" | "power" | "predictive"

export interface DialerSettings {
  configured: boolean
  id: string | null
  campaign_id: string
  mode: DialerMode
  pacing_ratio: number
  max_concurrent: number
  abandon_rate_cap: number
  default_timezone: string
  call_window_start: string
  call_window_end: string
  quiet_hours_start: string
  quiet_hours_end: string
  daily_call_limit: number | null
  max_attempts: number
  retry_schedule_minutes: number[]
  route_qualified_to_user_id: string | null
}
export type DialerSettingsInput = Omit<DialerSettings, "configured" | "id" | "campaign_id">

export interface CampaignStats {
  campaign_id: string
  status: string
  total_contacts: number
  contacts_by_status: Record<string, number>
  attempts: number
  dispositions: Record<string, number>
  answered: number
  answer_rate: number
  abandon_rate: number
  qualified: number
  qualified_rate: number
  avg_call_seconds: number | null
  scheduled_retries: number
  completion_rate: number
}

export interface CampaignOutcome {
  id: string
  contact_id: string
  call_id: string | null
  disposition: string
  source: string
  qualified: boolean
  notes: string | null
  callback_at: string | null
  created_at: string
}

export interface PreviewContact {
  contact_id: string
  customer_id: string
  name: string
  phone: string | null
  timezone: string
  attempts: number
}

export interface DispositionInput {
  disposition: string
  notes?: string
  callback_at?: string
  qualified?: boolean
}

export interface TelephonyMeta {
  dispositions: string[]
  dialer_modes: DialerMode[]
  default_quiet_hours: { start: string; end: string }
}

export interface SimpleCampaign {
  id: string
  name: string
  channel: string
  status: string
}

// ---------- DND ----------

export const apiListDnd = async () => (await apiClient.get<DndEntry[]>(`${BASE}/dnd`)).data
export const apiAddDnd = async (input: { e164_number: string; note?: string }) =>
  (await apiClient.post<DndEntry>(`${BASE}/dnd`, input)).data
export const apiRemoveDnd = async (id: string) => {
  await apiClient.delete(`${BASE}/dnd/${id}`)
}
export const apiCheckDnd = async (input: {
  e164_number: string
  timezone?: string
  enforce_quiet_hours: boolean
}) => (await apiClient.post<DndCheck>(`${BASE}/dnd/check`, input)).data

// ---------- dialer / campaigns ----------

export const apiTelephonyMeta = async () => (await apiClient.get<TelephonyMeta>(`${BASE}/meta`)).data
export const apiListCampaigns = async () => (await apiClient.get<SimpleCampaign[]>("/campaigns")).data

export const apiGetDialerSettings = async (campaignId: string) =>
  (await apiClient.get<DialerSettings>(`${BASE}/campaigns/${campaignId}/dialer-settings`)).data
export const apiPutDialerSettings = async (campaignId: string, input: DialerSettingsInput) =>
  (await apiClient.put<DialerSettings>(`${BASE}/campaigns/${campaignId}/dialer-settings`, input)).data
export const apiGetCampaignStats = async (campaignId: string) =>
  (await apiClient.get<CampaignStats>(`${BASE}/campaigns/${campaignId}/stats`)).data
export const apiListOutcomes = async (campaignId: string) =>
  (await apiClient.get<CampaignOutcome[]>(`${BASE}/campaigns/${campaignId}/outcomes`)).data
export const apiPreviewNext = async (campaignId: string) =>
  (await apiClient.get<PreviewContact | null>(`${BASE}/campaigns/${campaignId}/preview-next`)).data
export const apiSetDisposition = async (
  campaignId: string,
  contactId: string,
  input: DispositionInput
) =>
  (
    await apiClient.post<CampaignOutcome>(
      `${BASE}/campaigns/${campaignId}/contacts/${contactId}/disposition`,
      input
    )
  ).data

/** Downloads the results CSV through the authenticated client (a plain link would lack the bearer token). */
export async function apiDownloadCampaignCsv(campaignId: string): Promise<void> {
  const res = await apiClient.get<Blob>(`${BASE}/campaigns/${campaignId}/export.csv`, {
    responseType: "blob",
  })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement("a")
  a.href = url
  a.download = `campaign-${campaignId}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
