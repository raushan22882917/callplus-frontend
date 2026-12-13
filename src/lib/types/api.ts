// Complete TypeScript interfaces for Call Center Backend API

export type RoleName = 
  | "OWNER" 
  | "ADMIN" 
  | "MANAGER" 
  | "SUPERVISOR" 
  | "AGENT" 
  | "ANALYST" 
  | "BILLING"
  | string

export type PermissionCode =
  | "calls.read"
  | "calls.manage"
  | "customers.read"
  | "customers.manage"
  | "tickets.read"
  | "tickets.manage"
  | "agents.read"
  | "agents.manage"
  | "workflows.read"
  | "workflows.manage"
  | "campaigns.read"
  | "campaigns.manage"
  | "conversations.read"
  | "conversations.manage"
  | "integrations.read"
  | "integrations.manage"
  | "payments.read"
  | "payments.manage"
  | "analytics.read"
  | "billing.manage"
  | "settings.manage"
  | "users.read"
  | "users.manage"
  | "audit.read"
  | "assistant.use"
  | string

export interface TokenPair {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface TenantMembershipInfo {
  tenant_id: string
  tenant_name: string
  tenant_slug: string
  role_name: RoleName
}

export interface LoginResponse {
  requires_tenant_selection: boolean
  tenants: TenantMembershipInfo[]
  tokens: TokenPair | null
}

export interface CurrentUser {
  user_id: string
  email: string
  full_name: string
  tenant_id: string
  role_name: RoleName
  permission_codes: PermissionCode[]
  is_platform_admin: boolean
}

export interface TeamMember {
  membership_id: string
  user_id: string
  email: string
  full_name: string
  role_name: RoleName
  status: "invited" | "active" | "disabled"
  created_at: string
}

// Cross-tenant: a user with the global is_platform_admin bypass (see
// app/core/deps.py RequestContext.has_permission on the backend).
export interface PlatformAdmin {
  id: string
  email: string
  full_name: string
  is_platform_admin: boolean
}

export interface Tenant {
  id: string
  name: string
  slug: string
  industry: string | null
  timezone: string
  country: string | null
  currency: string
  status: "trial" | "active" | "suspended" | "cancelled"
  spam_protection_enabled: boolean
  spam_call_window_minutes: number
  spam_call_threshold: number
  /** Set once the business has declared the numbers that place automated calls. */
  a2p_declared_at?: string | null
  created_at: string
}

export interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
  tags: string[]
  /** Lasting facts the AI saved from earlier calls ("prefers mornings"). */
  preferences?: string[]
  created_at: string
  updated_at?: string
}

export type TicketStatus = "open" | "pending" | "resolved" | "closed"
export type TicketPriority = "low" | "medium" | "high" | "urgent"

export interface Ticket {
  id: string
  customer_id: string
  assigned_to_user_id: string | null
  subject: string
  status: TicketStatus
  priority: TicketPriority
  created_at: string
  updated_at?: string
}

export interface TicketComment {
  id: string
  ticket_id: string
  author_user_id: string
  body: string
  created_at: string
}

export type CallDirection = "inbound" | "outbound"
export type CallStatus = "queued" | "ringing" | "in_progress" | "completed" | "failed" | "no_answer"

export interface Call {
  id: string
  customer_id: string | null
  ai_agent_id: string | null
  direction: CallDirection
  status: CallStatus
  from_number: string
  to_number: string
  started_at: string | null
  ended_at: string | null
  duration_seconds: number | null
  recording_url: string | null
  summary: string | null
  sentiment: "positive" | "neutral" | "negative" | null
  intent: string | null
  outcome: string | null
  action_items: string[] | null
  analyzed_at: string | null
  mission?: { callback_of?: string | null; goal?: string; attempt?: number; questions?: string[] } | null
  answers?: Record<string, string> | null
  created_at: string
}

export interface TranscriptMessage {
  id?: string
  role: "assistant" | "user" | "system"
  content: string
  timestamp?: string
}

export type CallTranscript = TranscriptMessage[]

// Shape actually returned by GET /calls/{id}/transcript (MessageRead on the backend).
export interface RawTranscriptMessage {
  id: string
  direction: "inbound" | "outbound"
  sender: "customer" | "ai_agent" | "human_agent" | "staff_user"
  text: string | null
  media_url: string | null
  created_at: string
}

export interface AIAgent {
  id: string
  name: string
  description: string | null
  status: "draft" | "active" | "disabled"
  language: string
  voice: string | null
  /** Who hears callers. Always "sarvam" now; an older agent may still carry another value, which is shown and saved back as Sarvam. */
  stt_provider?: "sarvam" | string
  /** Who speaks. Always "sarvam" now; an older agent may still carry another value, which is shown as Sarvam. */
  tts_provider?: "sarvam" | string
  greeting: string | null
  system_prompt: string
  max_call_duration_seconds: number
  no_response_timeout_seconds: number
  max_no_response_retries: number
  no_response_prompt: string | null
  max_duration_message: string | null
  no_response_end_message: string | null
  /** How the voice should say names it would misread, e.g. { "Autobot360": "Auto bot three sixty" }. Audio only. */
  spoken_names?: Record<string, string>
  created_at: string
  updated_at?: string
}

export interface AIAgentTool {
  id: string
  tool_name: string
  enabled: boolean
  configuration: Record<string, unknown>
}

export interface PhoneNumber {
  id: string
  e164_number: string
  provider: string
  ai_agent_id: string | null
  created_at: string
  /** True when CallPlus provided the number from its own Vobiz account (a super admin assigned it). */
  platform_owned?: boolean
}

export interface BlockedCaller {
  id: string
  e164_number: string
  reason: string
  created_at: string
}

export interface WhatsAppAccount {
  id: string
  phone_number_id: string
  waba_id: string
  display_phone_number: string
  /** The AI agent that answers this number; null = staff answer from the inbox. */
  ai_agent_id: string | null
  created_at: string
}

export interface PaymentLink {
  id: string
  customer_id: string
  amount_paise: number
  currency: string
  description: string
  short_url: string
  status: "created" | "paid" | "expired" | "cancelled"
  created_at: string
}

export interface Plan {
  id: string
  code: "starter" | "growth" | "scale" | string
  name: string
  price_paise: number
  currency: string
  billing_interval: "month" | "year"
}

// What the workspace's plan includes and how much of it is used (GET /billing/entitlements).
export interface EntitlementMeter {
  key: string
  label: string
  unit: "min" | "msg" | "count"
  used: number
  limit: number | null // null = unlimited
  remaining: number | null
  percent: number | null
  period: "lifetime" | "month" | "total"
}

export interface Entitlements {
  tier: string
  name: string
  is_free: boolean
  max_call_seconds: number | null
  max_concurrent_calls: number | null
  daily_outbound_calls: number | null
  campaigns: boolean
  recording: boolean
  allow_overage: boolean
  price_month_inr: number
  meters: EntitlementMeter[]
}

// One plan's allowances (GET /billing/catalogue).
export interface TierCatalogueEntry {
  code: string
  name: string
  blurb: string
  price_month_inr: number
  price_year_inr: number
  ai_minutes: number | null
  ai_minutes_period: "lifetime" | "month"
  whatsapp_messages: number | null
  max_call_seconds: number | null
  phone_numbers: number | null
  agents: number | null
  team_members: number | null
  knowledge_documents: number | null
  campaigns: boolean
  recording: boolean
  custom: boolean
}

// The platform-admin catalog view — includes fields a tenant never needs
// to see (whether a plan is wired to Razorpay yet, whether it's disabled).
export interface PlanAdmin extends Plan {
  provider_plan_id: string | null
  is_active: boolean
}

export interface PlanCreateInput {
  code: string
  name: string
  price_paise: number
  currency: "INR" | "USD"
  billing_interval: "month" | "year"
  provider_plan_id?: string | null
}

export interface PlanUpdateInput {
  name?: string
  price_paise?: number
  currency?: "INR" | "USD"
  billing_interval?: "month" | "year"
  provider_plan_id?: string | null
  is_active?: boolean
}

export interface Subscription {
  id: string
  plan_id: string
  provider_subscription_id: string
  status: "created" | "active" | "past_due" | "cancelled" | "completed"
  current_period_end: string
  cancel_at_period_end: boolean
  created_at: string
}

export interface Invoice {
  id: string
  subscription_id: string
  amount_paise: number
  currency: string
  status: "pending" | "paid" | "failed"
  issued_at: string
  paid_at: string | null
}

export interface Workflow {
  id: string
  name: string
  trigger: "call_ended" | "ticket_created" | "customer_created" | "message_received" | string
  is_active: boolean
  definition: Record<string, unknown>
  created_at: string
  updated_at?: string
}

export interface WorkflowRun {
  id: string
  workflow_id: string
  status: "pending" | "running" | "completed" | "failed"
  trigger_payload: Record<string, unknown>
  error: string | null
  started_at: string
  completed_at: string | null
}

export interface Campaign {
  id: string
  name: string
  channel: "voice" | "whatsapp" | "email" | "sms"
  status: "draft" | "scheduled" | "running" | "paused" | "completed"
  ai_agent_id: string | null
  whatsapp_template_name: string | null
  email_subject?: string | null
  email_body?: string | null
  email_reply_to?: string | null
  /** Left on old SMS campaigns, which are retired. */
  sms_body?: string | null
  scheduled_at: string | null
  goal?: string | null
  questions?: string[]
  created_at: string
}

export interface CampaignPlan {
  name: string
  goal: string
  questions: string[]
  audience: { type: "all" | "tag" | "numbers"; tags: string[]; numbers: string[] }
  scheduled_at: string | null
}

export interface CampaignPlanReply {
  ready: boolean
  reply: string
  plan: CampaignPlan | null
}

export interface CampaignContact {
  id: string
  customer_id: string
  status: "pending" | "sent" | "failed" | "completed"
  attempted_at: string | null
  result: Record<string, unknown>
}

export interface Integration {
  id: string
  provider: string
  status: "connected" | "disconnected" | "error"
  config: Record<string, unknown>
  created_at: string
}

export interface AnalyticsOverview {
  customers_count: number
  calls_total: number
  calls_by_status: Record<string, number>
  calls_last_30_days: number
  tickets_total: number
  tickets_by_status: Record<string, number>
  open_tickets: number
  active_campaigns: number
}

export interface AnalyticsCalls {
  by_status: Record<string, number>
  by_direction: Record<string, number>
  total_duration_seconds: number
  daily_volume: Array<{ day: string; count: number }>
}

export interface AnalyticsTickets {
  by_status: Record<string, number>
  by_priority: Record<string, number>
  daily_created: Array<{ day: string; count: number }>
}

export interface AnalyticsCampaigns {
  by_status: Record<string, number>
  contacts_by_status: Record<string, number>
}

export interface AuditLog {
  id: string
  actor_user_id: string
  action: string
  resource_type: string
  resource_id: string
  extra: Record<string, unknown>
  created_at: string
}

// --- Assistant ---

export interface AssistantConversationSummary {
  id: string
  created_at: string
  title?: string
}

export interface AssistantMessage {
  id: string
  direction: "inbound" | "outbound"
  sender: "staff_user" | "ai_agent"
  text: string
  media_url?: string | null
  created_at: string
}

export interface AssistantChatRequest {
  conversation_id?: string | null
  message: string
  /** The page the person is looking at, so the assistant helps with that screen. */
  page?: string
}

export interface AssistantChatResponse {
  conversation_id: string
  reply_text: string
}



// --- Developer platform (API keys, webhooks, usage) ---
// NOTE: these endpoints are NOT in backend.md yet. The contract is specified in
// docs/backend-requirements.md and must be implemented server-side.

export type ApiKeyScope =
  | "calls:write"
  | "calls:read"
  | "agents:read"
  | "agents:write"
  | "customers:write"
  | "customers:read"
  | "messages:write"
  | "numbers:read"
  | "numbers:write"
  | "campaigns:read"
  | "campaigns:write"
  | "webhooks:manage"

export interface ApiKey {
  id: string
  name: string
  prefix: string // e.g. "ak_live_8f3a" — the only part ever shown again
  mode: "live" | "test"
  scopes: ApiKeyScope[]
  allowed_ips: string[] // empty = usable from anywhere
  last_used_at: string | null
  expires_at: string | null
  revoked_at: string | null
  created_at: string
}

export interface ApiKeyCreated extends ApiKey {
  secret: string // full key, returned exactly once at creation
}

export type WebhookEvent =
  | "call.started"
  | "call.ended"
  | "call.transcript_ready"
  | "ticket.created"
  | "message.received"
  | "campaign.completed"
  | "csat.received"

export interface WebhookEndpoint {
  id: string
  url: string
  events: WebhookEvent[]
  enabled: boolean
  created_at: string
}

export interface WebhookEndpointCreated extends WebhookEndpoint {
  signing_secret: string // returned once; used to verify X-Signature HMAC-SHA256
}

export interface WebhookDelivery {
  id: string
  endpoint_id: string
  event: WebhookEvent | "webhook.test"
  status: "pending" | "succeeded" | "failed"
  response_code: number | null
  attempts: number
  created_at: string
}

export interface UsageSummary {
  period_start: string
  period_end: string
  call_minutes: number
  stt_minutes: number
  tts_characters: number
  whatsapp_messages: number
  api_requests: number
  estimated_cost_paise: number
  quota: {
    call_minutes: number | null
    api_requests_per_minute: number | null
    concurrent_calls: number | null
  }
  daily: { day: string; call_minutes: number; api_requests: number }[]
}

// --- CSAT surveys (backend: /csat) ---

export type CsatChannel = "auto" | "whatsapp" | "sms"

export interface CsatSettings {
  enabled: boolean
  after_calls: boolean
  after_tickets: boolean
  channel: CsatChannel
  delay_minutes: number
  cooldown_hours: number
  expire_hours: number
  min_call_seconds: number
  low_score_ticket_threshold: number
  question: string
  thank_you: string
}

export interface CsatSummary {
  days: number
  surveys_sent: number
  responses: number
  response_rate: number | null
  average_rating: number | null
  csat_percent: number | null
  distribution: Record<"1" | "2" | "3" | "4" | "5", number>
  by_source: Record<string, { average_rating: number; responses: number }>
  by_status: Record<string, number>
}

export interface CsatSurvey {
  id: string
  customer_id: string
  source_type: "call" | "ticket"
  source_id: string
  channel: "whatsapp" | "sms" | null
  status: "pending" | "sent" | "answered" | "expired" | "failed"
  rating: number | null
  comment: string | null
  error: string | null
  send_at: string
  sent_at: string | null
  answered_at: string | null
}

// --- Cost controls (backend: /cost-controls) ---

export interface CostControls {
  monthly_budget: number | null
  alert_thresholds: number[]
  alert_emails: string[]
  pause_outbound_at_budget: boolean
  daily_outbound_call_cap: number | null
  max_concurrent_outbound: number | null
}

export interface CostStatus {
  period: string
  currency: string
  spend: number
  budget: number | null
  percent_used: number | null
  level: number
  forecast: number
  outbound_paused: boolean
  outbound_today: number
  daily_outbound_call_cap: number | null
  outbound_in_flight: number
  max_concurrent_outbound: number | null
}

export interface CostAlert {
  id: string
  kind: "budget" | "blocked"
  period: string
  level: number
  spend: number
  budget: number | null
  message: string
  created_at: string
}

export interface CostBreakdown {
  month: string
  currency: string
  total: number
  daily: { date: string; cost: number; calls: number; minutes: number }[]
  by_agent: { agent_id: string; name: string; calls: number; minutes: number; cost: number }[]
  top_calls: { call_id: string; direction: "inbound" | "outbound"; number: string | null; minutes: number; cost: number; at: string }[]
  avg_cost_per_call: number | null
  avg_cost_per_minute: number | null
  rates_source: string
}

// --- Sessions (backend: /auth/sessions) ---

export interface UserSession {
  id: string
  device: string
  ip_address: string | null
  created_at: string
  last_seen_at: string
  current: boolean
}

export interface AuditFilters {
  action?: string
  resource_type?: string
  since?: string
  until?: string
}

// --- Post-call messages (backend: /post-call) ---

export interface PostCallSettings {
  enabled: boolean
  customer_sms: boolean
  customer_email: boolean
  customer_whatsapp: boolean
  staff_email: boolean
  staff_emails: string[]
  include_summary: boolean
  min_call_seconds: number
  sms_message: string
  email_subject: string
  /** Filled by the server: can WhatsApp after a call go out? */
  whatsapp_connected?: boolean
  whatsapp_template?: string | null
  whatsapp_template_status?: string | null
}

export interface CallNotification {
  id: string
  call_id: string
  channel: "sms" | "email" | "whatsapp"
  audience: "customer" | "staff"
  recipient: string
  status: "pending" | "sent" | "failed" | "skipped"
  error: string | null
  created_at: string
}

// --- Website chat leads (backend: /widget-leads) ---

export type LeadCallStatus = "none" | "requested" | "calling" | "completed" | "no_answer" | "failed" | "blocked"

export interface WidgetLead {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  interest: string | null
  /** What the visitor typed into the business's own questions, with the labels as they were asked. */
  answers: { key: string; label: string; type: string; value: string | number | boolean }[]
  page_url: string | null
  consent_call: boolean
  call_status: LeadCallStatus
  call_attempts: number
  call_id: string | null
  crm_lead_id: string | null
  conversation_id: string | null
  created_at: string
}

export interface WidgetLeadDetail extends WidgetLead {
  referrer: string | null
  utm: Record<string, string>
  user_agent: string | null
  ip_address: string | null
  consent_text: string | null
  consent_at: string | null
  consent_ip: string | null
  call_note: string | null
  call_requested_at: string | null
  last_call_error: string | null
  customer_id: string | null
}

export interface WidgetLeadSummary {
  days: number
  leads: number
  with_phone: number
  call_requests: number
  calls_completed: number
  needs_follow_up: number
}

export interface ScheduledCallback {
  id: string
  customer_id: string
  customer_name: string | null
  due_at: string
  status: string
  payload: { reason?: string; attempt?: number; to_number?: string | null }
}


/** One provider: CallPlus's own account vs the workspace's own, and which one a call will use. */
export interface ProviderModeState {
  provider: "sarvam" | "llm" | string
  label: string
  own_connected: boolean
  managed_available: boolean
  choice: "own" | "managed" | null
  using: "own" | "managed" | "none"
  /** Extra minutes counted per call minute when it runs on CallPlus's account. */
  managed_extra_minutes: number
}

export interface ProviderCatalogue {
  stt: { id: string; label: string; connected: boolean }[]
  tts: { id: string; label: string; connected: boolean }[]
  languages: { indian: Record<string, string> }
  llm_presets: Record<string, { label: string; model: string; url: string }>
  llm: { connected: boolean; label: string | null; model: string | null }
  modes: ProviderModeState[]
}

export interface VoiceClone {
  id: string
  /** "sarvam"; an older clone made with another provider can still be listed and deleted, not used. */
  provider: "sarvam" | string
  provider_voice_id: string
  name: string
  speaker_name: string
  language: string | null
  key_source: "own" | "managed"
  status: "ready" | "needs_verification"
  requires_verification: boolean
  sample_seconds: number | null
  consent_version: string
  consent_at: string
  created_at: string
}

export interface VoiceCloneScript {
  provider: "sarvam"
  /** The languages a Sarvam voice can speak. */
  languages: Record<string, string> | null
  version: string
  consent_text: string
  reading_passage: string
  min_seconds: number
  max_seconds: number
  available: boolean
  source: "own" | "managed" | null
  limit: number
  used: number
}
