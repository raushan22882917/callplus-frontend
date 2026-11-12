import { apiClient } from "@/lib/api/client"

const BASE = "/telephony_plus"

// ---------- types ----------

export type IvrActionKind =
  | "ai_agent"
  | "queue"
  | "ring_group"
  | "forward"
  | "voicemail"
  | "submenu"
  | "hangup"

export interface IvrAction {
  action: IvrActionKind
  target_id?: string
  number?: string
  message?: string
  label?: string
}

export interface IvrMenu {
  id: string
  name: string
  number: string | null
  greeting_text: string
  language: string
  options: Record<string, IvrAction>
  is_active: boolean
  timeout_seconds: number
  max_retries: number
  after_hours_action: IvrAction | null
  after_hours_message: string | null
  created_at: string
}
export type IvrMenuInput = Omit<IvrMenu, "id" | "created_at">

export interface CallQueue {
  id: string
  name: string
  strategy: "round_robin" | "longest_idle" | "simultaneous"
  max_wait_seconds: number
  overflow_action: IvrAction
  hold_message: string
  hold_music_url: string | null
  members: string[]
  created_at: string
}
export type CallQueueInput = Omit<CallQueue, "id" | "created_at">

export interface RingGroup {
  id: string
  name: string
  members: string[]
  strategy: "simultaneous" | "sequential"
  timeout_seconds: number
  created_at: string
}
export type RingGroupInput = Omit<RingGroup, "id" | "created_at">

export interface ForwardingRule {
  id: string
  number: string
  condition: "always" | "after_hours"
  destination_type: "number" | "ring_group" | "queue"
  destination: string
  priority: number
  is_active: boolean
  created_at: string
}
export type ForwardingRuleInput = Omit<ForwardingRule, "id" | "created_at">

export interface NumberRouting {
  id: string
  e164_number: string
  department: string | null
  target_type: "ivr" | "ai_agent" | "queue" | "ring_group"
  target_id: string | null
  created_at: string
}
export type NumberRoutingInput = Omit<NumberRouting, "id" | "created_at">

export interface SipTrunk {
  id: string
  label: string
  provider: string
  termination_uri: string
  credentials_ref: string | null
  caller_id: string | null
  origination_uri: string | null
  is_active: boolean
  twilio_trunk_sid: string | null
  sync_status: string
  sync_error: string | null
  synced_at: string | null
  created_at: string
}
export type SipTrunkInput = Pick<
  SipTrunk,
  "label" | "provider" | "termination_uri" | "credentials_ref" | "caller_id" | "origination_uri" | "is_active"
>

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

export interface ParkedCall {
  id: string
  call_id: string
  slot: string
  parked_at: string
  retrieved_at: string | null
}

export interface TelephonyMeta {
  dispositions: string[]
  dialer_modes: DialerMode[]
  ivr_actions: IvrActionKind[]
  queue_strategies: string[]
  ring_strategies: string[]
  default_quiet_hours: { start: string; end: string }
}

export interface SimpleCampaign {
  id: string
  name: string
  channel: string
  status: string
}

export interface SimpleAgent {
  id: string
  name: string
}

export interface LiveCall {
  id: string
  from_number: string | null
  to_number: string | null
  status: string
}

// ---------- generic CRUD ----------

function crud<T, I>(path: string) {
  return {
    list: async () => (await apiClient.get<T[]>(`${BASE}${path}`, { params: { limit: 200 } })).data,
    create: async (input: I) => (await apiClient.post<T>(`${BASE}${path}`, input)).data,
    update: async (id: string, input: Partial<I>) =>
      (await apiClient.patch<T>(`${BASE}${path}/${id}`, input)).data,
    remove: async (id: string) => {
      await apiClient.delete(`${BASE}${path}/${id}`)
    },
  }
}

export const ivrMenusApi = crud<IvrMenu, IvrMenuInput>("/ivr-menus")
export const queuesApi = crud<CallQueue, CallQueueInput>("/queues")
export const ringGroupsApi = crud<RingGroup, RingGroupInput>("/ring-groups")
export const forwardingApi = crud<ForwardingRule, ForwardingRuleInput>("/forwarding-rules")
export const numberRoutingApi = crud<NumberRouting, NumberRoutingInput>("/number-routing")
export const sipTrunksApi = {
  ...crud<SipTrunk, SipTrunkInput>("/sip-trunks"),
  sync: async (id: string) => (await apiClient.post<SipTrunk>(`${BASE}/sip-trunks/${id}/sync`)).data,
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
export const apiListAiAgents = async () => (await apiClient.get<SimpleAgent[]>("/ai-agents")).data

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

// ---------- call tools ----------

export const apiListParked = async () => (await apiClient.get<ParkedCall[]>(`${BASE}/parked-calls`)).data
export const apiParkCall = async (callId: string) =>
  (await apiClient.post<ParkedCall>(`${BASE}/calls/${callId}/park`, {})).data
export const apiRetrieveParked = async (parkedId: string, agentNumber: string) =>
  (await apiClient.post<ParkedCall>(`${BASE}/parked-calls/${parkedId}/retrieve`, { agent_number: agentNumber })).data
export const apiMaskedBridge = async (input: {
  agent_number: string
  customer_number: string
  caller_id?: string
}) =>
  (
    await apiClient.post<{ call_id: string; provider_call_sid: string; caller_id: string }>(
      `${BASE}/masked-bridge`,
      input
    )
  ).data
export const apiListLiveCalls = async () =>
  (await apiClient.get<LiveCall[]>("/calls", { params: { status: "in_progress", limit: 50 } })).data
