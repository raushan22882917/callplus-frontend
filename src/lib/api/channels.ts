import { apiClient } from "@/lib/api/client"

export type ChannelKey =
  | "sms"
  | "email"
  | "web_chat"
  | "web_form"
  | "voicemail"

/** Conversation channels shown in the inbox (voice/whatsapp have no settings card). */
export type InboxChannel =
  | "voice"
  | "whatsapp"
  | "sms"
  | "email"
  | "web_chat"
  | "web_form"

export interface ChannelSettings {
  channel: ChannelKey
  label: string
  enabled: boolean
  public_key: string | null
  external_id: string | null
  ai_agent_id: string | null
  config: Record<string, unknown>
  /** Names only; secret values are never returned by the API. */
  credentials_set: string[]
  webhook_url: string | null
  widget_snippet: string | null
  setup_notes: string
}

export interface ChannelSettingsUpdate {
  enabled?: boolean
  ai_agent_id?: string | null
  clear_ai_agent?: boolean
  external_id?: string | null
  config?: Record<string, unknown>
  /** Write-only. Empty string removes the credential. */
  credentials?: Record<string, string>
  rotate_public_key?: boolean
}

export interface InboxCustomer {
  id: string
  name: string
  phone: string | null
  email: string | null
}

export interface InboxItem {
  id: string
  channel: InboxChannel
  customer: InboxCustomer | null
  subject: string | null
  contact_address: string | null
  last_message: {
    text: string | null
    direction: "inbound" | "outbound"
    sender: string
    created_at: string
  } | null
  last_message_at: string
  unread_count: number
  created_at: string
}

export interface ThreadMessage {
  id: string
  direction: "inbound" | "outbound"
  sender: "customer" | "ai_agent" | "human_agent" | "staff_user"
  text: string | null
  media_url: string | null
  /** Outbound only: sent | delivered | read | failed (WhatsApp). */
  delivery_status?: string | null
  delivery_error?: string | null
  created_at: string
}

export interface Thread {
  conversation: InboxItem
  messages: ThreadMessage[]
  can_reply: boolean
  reply_hint: string | null
  /** Set while staff have taken over; the AI agent stays quiet until then. */
  ai_paused_until?: string | null
  /** WhatsApp: free text allowed only within 24h of the customer's last message. */
  whatsapp_window_open?: boolean | null
}

export interface Voicemail {
  id: string
  missed_call_id: string | null
  customer_id: string | null
  customer_name: string | null
  from_number: string | null
  to_number: string | null
  recording_url: string | null
  duration_seconds: number | null
  transcription: string | null
  transcription_status: "pending" | "completed" | "failed"
  handled: boolean
  handled_at: string | null
  created_at: string
}

export interface MissedCall {
  id: string
  call_id: string | null
  customer_id: string | null
  customer_name: string | null
  from_number: string | null
  to_number: string | null
  reason: "no-answer" | "busy" | "failed" | "voicemail"
  handled: boolean
  handled_at: string | null
  callback_call_id: string | null
  created_at: string
  voicemail: Voicemail | null
}

export interface CallRequestResult {
  call_id: string
  status: string
  mode: "ai" | "bridge"
}

export interface CallOptions {
  mode: "ai" | "bridge"
  ai_agent_id?: string | null
  from_number?: string | null
  agent_phone?: string | null
}

export const apiGetChannelSettings = async (): Promise<ChannelSettings[]> =>
  (await apiClient.get<ChannelSettings[]>("/channels/settings")).data

export const apiUpdateChannelSettings = async (
  channel: ChannelKey,
  payload: ChannelSettingsUpdate
): Promise<ChannelSettings> =>
  (await apiClient.put<ChannelSettings>(`/channels/settings/${channel}`, payload)).data

export const apiGetInbox = async (params: {
  channel?: string
  unread_only?: boolean
  q?: string
  limit?: number
  offset?: number
}): Promise<InboxItem[]> =>
  (await apiClient.get<InboxItem[]>("/channels/inbox", { params })).data

export const apiGetThread = async (id: string): Promise<Thread> =>
  (await apiClient.get<Thread>(`/channels/conversations/${id}`)).data

export const apiMarkThreadRead = async (id: string): Promise<void> => {
  await apiClient.post(`/channels/conversations/${id}/read`)
}

export const apiSetThreadAI = async (id: string, active: boolean): Promise<Thread> =>
  (await apiClient.post<Thread>(`/channels/conversations/${id}/ai`, { active })).data

export const apiReplyToThread = async (id: string, text: string): Promise<ThreadMessage> =>
  (await apiClient.post<ThreadMessage>(`/channels/conversations/${id}/reply`, { text })).data

export const apiGetMissedCalls = async (handled?: boolean): Promise<MissedCall[]> =>
  (await apiClient.get<MissedCall[]>("/channels/missed-calls", { params: { handled, limit: 200 } }))
    .data

export const apiSetMissedCallHandled = async (id: string, handled: boolean): Promise<MissedCall> =>
  (await apiClient.post<MissedCall>(`/channels/missed-calls/${id}/handled`, { handled })).data

export const apiCallbackMissedCall = async (
  id: string,
  options: CallOptions
): Promise<CallRequestResult> =>
  (await apiClient.post<CallRequestResult>(`/channels/missed-calls/${id}/callback`, options)).data

export const apiGetVoicemails = async (handled?: boolean): Promise<Voicemail[]> =>
  (await apiClient.get<Voicemail[]>("/channels/voicemails", { params: { handled, limit: 200 } }))
    .data

export const apiSetVoicemailHandled = async (id: string, handled: boolean): Promise<Voicemail> =>
  (await apiClient.post<Voicemail>(`/channels/voicemails/${id}/handled`, { handled })).data

export const apiClickToCall = async (
  payload: CallOptions & { to_number: string }
): Promise<CallRequestResult> =>
  (await apiClient.post<CallRequestResult>("/channels/click-to-call", payload)).data

/** Twilio recordings need credentials, so the API proxies them; returns a blob for an <audio> element. */
export const apiGetVoicemailRecording = async (id: string): Promise<Blob> =>
  (await apiClient.get<Blob>(`/channels/voicemails/${id}/recording`, { responseType: "blob" })).data

export interface KnowledgeMatch {
  title: string
  excerpt: string
  score: number
}

export interface KnowledgeCheck {
  /** How many documents the business has in total. */
  documents: number
  matches: KnowledgeMatch[]
}

/** What the website chat would be given from the knowledge base for a question (no AI call is made). */
export async function apiCheckWebChatKnowledge(question: string): Promise<KnowledgeCheck> {
  return (await apiClient.post<KnowledgeCheck>("/channels/web-chat/knowledge-check", { question })).data
}

export interface WebChatStatus {
  /** True once a real website has loaded the widget. */
  connected: boolean
  sites: { site: string; last_seen_at: string }[]
  /** A page with the real widget on it, for trying the chat before installing. */
  test_url: string | null
}

export async function apiGetWebChatStatus(): Promise<WebChatStatus> {
  return (await apiClient.get<WebChatStatus>("/channels/web-chat/status")).data
}


// --- Follow up after a call: WhatsApp, SMS or email from the same inbox ---

export type FollowUpVia = "whatsapp" | "sms" | "email"

export interface FollowUpOption {
  available: boolean
  reason: string | null
}

export interface FollowUpOptions {
  customer: { name: string | null; phone: string | null; email: string | null }
  whatsapp: FollowUpOption & { window_open?: boolean; templates: { id: string; name: string; preview: string }[] }
  sms: FollowUpOption
  email: FollowUpOption
}

export const apiGetFollowUpOptions = async (conversationId: string): Promise<FollowUpOptions> =>
  (await apiClient.get<FollowUpOptions>(`/channels/conversations/${conversationId}/follow-up`)).data

export const apiSendFollowUp = async (
  conversationId: string,
  body: { via: FollowUpVia; text?: string; subject?: string; template_id?: string },
): Promise<{ conversation_id: string; channel: FollowUpVia; message: ThreadMessage }> =>
  (await apiClient.post(`/channels/conversations/${conversationId}/follow-up`, body)).data
