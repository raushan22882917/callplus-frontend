import { apiClient } from "@/lib/api/client"

export type AgentStatus = "available" | "busy" | "away" | "offline"
export type HandlerState = "ai" | "human"

export const AGENT_STATUSES: { value: AgentStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "busy", label: "Busy" },
  { value: "away", label: "Away" },
  { value: "offline", label: "Offline" },
]

export interface AgentProfile {
  user_id: string
  status: AgentStatus
  phone_number: string | null
  skills: string[]
  languages: string[]
  departments: string[]
  is_vip_handler: boolean
  max_concurrent: number
  status_changed_at: string | null
}

export interface AgentWithUser extends AgentProfile {
  full_name: string
  email: string
  active_calls: number
}

export interface AgentProfileUpdate {
  phone_number?: string | null
  skills?: string[]
  languages?: string[]
  departments?: string[]
  is_vip_handler?: boolean
  max_concurrent?: number
}

export interface BusinessWindow {
  weekday: number
  start: string
  end: string
}

export interface BusinessHours {
  timezone: string
  windows: BusinessWindow[]
  fallback_action: "voicemail" | "callback"
  fallback_message: string | null
}

export interface Holiday {
  id: string
  day: string
  name: string
}

export interface RoutingPreview {
  action: "ring" | "voicemail" | "callback" | "legacy"
  reason: string
  message: string | null
  targets: { user_id: string; phone_number: string; score: number; full_name: string | null }[]
}

export interface LiveCall {
  id: string
  status: string
  direction: string
  customer_name: string | null
  from_number: string | null
  started_at: string | null
  seconds_elapsed: number
  sentiment: string | null
  intent: string | null
  handler: HandlerState
  handler_user_id: string | null
  handler_name: string | null
  waiting: boolean
}

export interface SlaBreach {
  ticket_id: string
  subject: string
  priority: string
  age_hours: number
  limit_hours: number
}

export interface LiveBoard {
  calls: LiveCall[]
  ai_count: number
  human_count: number
  waiting_count: number
  agents_by_status: Record<AgentStatus, number>
  sla_breaches: SlaBreach[]
  sla_policy_hours: Record<string, number>
}

export interface HandoffPackage {
  call_id: string
  status: string
  direction: string
  from_number: string | null
  to_number: string | null
  started_at: string | null
  handler: HandlerState
  handler_user_id: string | null
  customer: {
    id: string
    name: string
    phone: string | null
    email: string | null
    tags: string[]
    is_vip: boolean
  } | null
  transcript: { sender: string; text: string | null; at: string }[]
  summary: string | null
  sentiment: string | null
  intent: string | null
  outcome: string | null
  action_items: string[]
  previous_calls: {
    id: string
    started_at: string | null
    duration_seconds: number | null
    summary: string | null
    sentiment: string | null
    outcome: string | null
  }[]
  tickets: { id: string; subject: string; status: string; priority: string; created_at: string }[]
  suggested_next_action: { label: string; reason: string }
  recording_url: string | null
}

export interface ControlResult {
  call_id: string
  state: HandlerState
  on_hold: boolean
  muted: boolean
  detail: string | null
}

export type SupervisorMode = "listen" | "whisper" | "barge"

export const apiGetMyProfile = async () => (await apiClient.get<AgentProfile>("/workspace/me")).data
export const apiSetMyStatus = async (status: AgentStatus, phone_number?: string) =>
  (await apiClient.put<AgentProfile>("/workspace/me/status", { status, phone_number })).data

export const apiGetAgents = async () => (await apiClient.get<AgentWithUser[]>("/workspace/agents")).data
export const apiUpdateAgent = async (userId: string, data: AgentProfileUpdate) =>
  (await apiClient.put<AgentProfile>(`/workspace/agents/${userId}`, data)).data

export const apiGetBusinessHours = async () =>
  (await apiClient.get<BusinessHours>("/workspace/business-hours")).data
export const apiPutBusinessHours = async (data: BusinessHours) =>
  (await apiClient.put<BusinessHours>("/workspace/business-hours", data)).data
export const apiGetHolidays = async () => (await apiClient.get<Holiday[]>("/workspace/holidays")).data
export const apiCreateHoliday = async (day: string, name: string) =>
  (await apiClient.post<Holiday>("/workspace/holidays", { day, name })).data
export const apiDeleteHoliday = async (id: string) => {
  await apiClient.delete(`/workspace/holidays/${id}`)
}
export const apiPreviewRouting = async (params: {
  language?: string
  department?: string
  vip?: boolean
  issue_type?: string
}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined))
  return (await apiClient.get<RoutingPreview>("/workspace/routing/preview", { params: clean })).data
}

export const apiGetLiveBoard = async () => (await apiClient.get<LiveBoard>("/workspace/live")).data
export const apiGetHandoff = async (callId: string) =>
  (await apiClient.get<HandoffPackage>(`/workspace/calls/${callId}/handoff`)).data
export const apiSummarizeHandoff = async (callId: string) =>
  (await apiClient.post<HandoffPackage>(`/workspace/calls/${callId}/handoff/summarize`)).data

const control = async (callId: string, action: string, body?: object) =>
  (await apiClient.post<ControlResult>(`/workspace/calls/${callId}/${action}`, body ?? {})).data

export const apiTakeOver = (callId: string) => control(callId, "takeover")
export const apiReturnToAi = (callId: string) => control(callId, "return-to-ai")
export const apiHold = (callId: string, hold: boolean) => control(callId, hold ? "hold" : "unhold")
export const apiMute = (callId: string, mute: boolean) => control(callId, mute ? "mute" : "unmute")
export const apiTransfer = (
  callId: string,
  body: { mode: "cold" | "warm"; user_id?: string; phone_number?: string }
) => control(callId, "transfer", body)
export const apiConferenceAdd = (callId: string, body: { user_id?: string; phone_number?: string }) =>
  control(callId, "conference/add", body)
export const apiRequestCallback = (callId: string, body: { note?: string; priority?: string }) =>
  control(callId, "callback", body)
export const apiSupervisor = (callId: string, mode: SupervisorMode) =>
  control(callId, `supervisor/${mode}`)

// ---------- classic transfer targets ----------
// Numbers a transferred call rings when no team member has a phone number set. Lower priority rings first.

export interface TransferTarget {
  id: string
  name: string
  phone_number: string
  is_active: boolean
  priority: number
  created_at: string
}

export type TransferTargetInput = {
  name: string
  phone_number: string
  is_active?: boolean
  priority?: number
}

export const apiListTransferTargets = async (): Promise<TransferTarget[]> =>
  (await apiClient.get<TransferTarget[]>("/transfer-targets")).data
export const apiCreateTransferTarget = async (data: TransferTargetInput): Promise<TransferTarget> =>
  (await apiClient.post<TransferTarget>("/transfer-targets", data)).data
export const apiUpdateTransferTarget = async (id: string, data: Partial<TransferTargetInput>): Promise<TransferTarget> =>
  (await apiClient.patch<TransferTarget>(`/transfer-targets/${id}`, data)).data
export const apiDeleteTransferTarget = async (id: string): Promise<void> => {
  await apiClient.delete(`/transfer-targets/${id}`)
}
