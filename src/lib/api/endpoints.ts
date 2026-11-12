import { apiClient } from "./client"
import {
  TokenPair,
  LoginResponse,
  CurrentUser,
  TeamMember,
  PlatformAdmin,
  Tenant,
  Customer,
  Ticket,
  TicketComment,
  Call,
  CallTranscript,
  RawTranscriptMessage,
  AIAgent,
  AIAgentTool,
  PhoneNumber,
  AvailablePhoneNumber,
  BlockedCaller,
  WhatsAppAccount,
  PaymentLink,
  Plan,
  Entitlements,
  TierCatalogueEntry,
  PlanAdmin,
  PlanCreateInput,
  PlanUpdateInput,
  Subscription,
  Invoice,
  Workflow,
  WorkflowRun,
  Campaign,
  CampaignContact,
  ScheduledCallback,
  CampaignPlan,
  CampaignPlanReply,
  Integration,
  ProviderCatalogue,
  ProviderModeState,
  VoiceClone,
  VoiceCloneScript,
  ElevenLabsVoice,
  AnalyticsOverview,
  AnalyticsCalls,
  AnalyticsTickets,
  AnalyticsCampaigns,
  AuditLog,
  AssistantConversationSummary,
  AssistantMessage,
  AssistantChatRequest,
  AssistantChatResponse,
  ApiKey,
  ApiKeyCreated,
  ApiKeyScope,
  WebhookEndpoint,
  WebhookEndpointCreated,
  WebhookDelivery,
  WebhookEvent,
  UsageSummary,
} from "@/lib/types/api"

// --- Auth Endpoints ---

export async function apiSignup(data: {
  company_name: string
  tenant_slug: string
  full_name: string
  email: string
  password: string
}): Promise<TokenPair> {
  const res = await apiClient.post<TokenPair>("/auth/signup", data)
  return res.data
}

export async function apiLogin(data: {
  email: string
  password: string
  tenant_slug?: string | null
}): Promise<LoginResponse> {
  const res = await apiClient.post<LoginResponse>("/auth/login", data)
  return res.data
}

export async function apiRefresh(refreshToken: string): Promise<TokenPair> {
  const res = await apiClient.post<TokenPair>("/auth/refresh", {
    refresh_token: refreshToken,
  })
  return res.data
}

export async function apiSwitchTenant(tenantSlug: string): Promise<TokenPair> {
  const res = await apiClient.post<TokenPair>("/auth/switch-tenant", {
    tenant_slug: tenantSlug,
  })
  return res.data
}

export async function apiForgotPassword(email: string): Promise<{ message: string }> {
  const res = await apiClient.post<{ message: string }>("/auth/forgot-password", { email })
  return res.data
}

export async function apiResetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  const res = await apiClient.post<{ message: string }>("/auth/reset-password", {
    token,
    new_password: newPassword,
  })
  return res.data
}

// --- Users & Tenants ---

export async function apiGetMe(): Promise<CurrentUser> {
  const res = await apiClient.get<CurrentUser>("/users/me")
  return res.data
}

export async function apiGetUsers(): Promise<TeamMember[]> {
  const res = await apiClient.get<TeamMember[]>("/users")
  return res.data
}

export async function apiInviteUser(data: {
  email: string
  full_name: string
  role_name: string
}): Promise<{ membership_id: string; email: string; temporary_password: string | null }> {
  const res = await apiClient.post<{ membership_id: string; email: string; temporary_password: string | null }>(
    "/users/invite",
    data
  )
  return res.data
}

export async function apiUpdateUser(
  membershipId: string,
  data: { role_name?: string; status?: "active" | "disabled" | "invited" }
): Promise<TeamMember> {
  const res = await apiClient.patch<TeamMember>(`/users/${membershipId}`, data)
  return res.data
}

// --- Platform admins (cross-tenant, requires is_platform_admin) ---

export async function apiListPlatformAdmins(): Promise<PlatformAdmin[]> {
  const res = await apiClient.get<PlatformAdmin[]>("/users/admin/platform-admins")
  return res.data
}

export async function apiGrantPlatformAdmin(email: string): Promise<PlatformAdmin> {
  const res = await apiClient.post<PlatformAdmin>("/users/admin/platform-admins", { email })
  return res.data
}

export async function apiRevokePlatformAdmin(userId: string): Promise<PlatformAdmin> {
  const res = await apiClient.delete<PlatformAdmin>(`/users/admin/platform-admins/${userId}`)
  return res.data
}

export async function apiGetTenantMe(): Promise<Tenant> {
  const res = await apiClient.get<Tenant>("/tenants/me")
  return res.data
}

export async function apiUpdateTenantMe(data: Partial<Tenant>): Promise<Tenant> {
  const res = await apiClient.patch<Tenant>("/tenants/me", data)
  return res.data
}

// --- Customers ---

export async function apiGetCustomers(limit: number = 50, offset: number = 0): Promise<Customer[]> {
  const res = await apiClient.get<Customer[]>("/customers", {
    params: { limit, offset },
  })
  return res.data
}

export async function apiGetCustomer(id: string): Promise<Customer> {
  const res = await apiClient.get<Customer>(`/customers/${id}`)
  return res.data
}

export async function apiCreateCustomer(data: {
  name: string
  phone?: string | null
  email?: string | null
  tags?: string[]
}): Promise<Customer> {
  const res = await apiClient.post<Customer>("/customers", data)
  return res.data
}

export async function apiUpdateCustomer(
  id: string,
  data: Partial<Omit<Customer, "id" | "created_at" | "updated_at">>
): Promise<Customer> {
  const res = await apiClient.patch<Customer>(`/customers/${id}`, data)
  return res.data
}

export async function apiDeleteCustomer(id: string): Promise<void> {
  await apiClient.delete(`/customers/${id}`)
}

// --- Tickets ---

export async function apiGetTickets(limit: number = 50, offset: number = 0): Promise<Ticket[]> {
  const res = await apiClient.get<Ticket[]>("/tickets", {
    params: { limit, offset },
  })
  return res.data
}

export async function apiGetTicket(id: string): Promise<Ticket> {
  const res = await apiClient.get<Ticket>(`/tickets/${id}`)
  return res.data
}

export async function apiCreateTicket(data: {
  customer_id: string
  subject: string
  priority?: "low" | "medium" | "high" | "urgent"
}): Promise<Ticket> {
  const res = await apiClient.post<Ticket>("/tickets", data)
  return res.data
}

export async function apiUpdateTicket(
  id: string,
  data: {
    status?: "open" | "pending" | "resolved" | "closed"
    priority?: "low" | "medium" | "high" | "urgent"
    assigned_to_user_id?: string | null
  }
): Promise<Ticket> {
  const res = await apiClient.patch<Ticket>(`/tickets/${id}`, data)
  return res.data
}

export async function apiGetTicketComments(ticketId: string): Promise<TicketComment[]> {
  const res = await apiClient.get<TicketComment[]>(`/tickets/${ticketId}/comments`)
  return res.data
}

export async function apiCreateTicketComment(ticketId: string, body: string): Promise<TicketComment> {
  const res = await apiClient.post<TicketComment>(`/tickets/${ticketId}/comments`, { body })
  return res.data
}

// --- Calls ---

export async function apiGetScheduledCallbacks(): Promise<ScheduledCallback[]> {
  const res = await apiClient.get<ScheduledCallback[]>("/operations/follow-ups", { params: { status: "pending", channel: "call" } })
  return res.data
}

export async function apiGetCalls(
  limit: number = 50,
  offset: number = 0,
  aiAgentId?: string
): Promise<Call[]> {
  const res = await apiClient.get<Call[]>("/calls", {
    params: { limit, offset, ai_agent_id: aiAgentId },
  })
  return res.data
}

export async function apiGetCall(id: string): Promise<Call> {
  const res = await apiClient.get<Call>(`/calls/${id}`)
  return res.data
}

export async function apiAnalyzeCall(id: string): Promise<Call> {
  const res = await apiClient.post<Call>(`/calls/${id}/analyze`)
  return res.data
}

export async function apiCreateCall(data: {
  customer_id?: string | null
  direction: "inbound" | "outbound"
  to_number: string
  from_number: string
  ai_agent_id: string
}): Promise<Call> {
  const res = await apiClient.post<Call>("/calls", data)
  return res.data
}

export async function apiGetCallTranscript(callId: string): Promise<CallTranscript> {
  const res = await apiClient.get<RawTranscriptMessage[]>(`/calls/${callId}/transcript`)
  return res.data.map((msg) => ({
    id: msg.id,
    role: msg.sender === "ai_agent" ? "assistant" : msg.sender === "customer" ? "user" : "system",
    content: msg.text ?? "",
    timestamp: msg.created_at,
  }))
}

// --- AI Agents & Phone Numbers ---

export async function apiGetAIAgents(): Promise<AIAgent[]> {
  const res = await apiClient.get<AIAgent[]>("/ai-agents")
  return res.data
}

export async function apiGetAIAgent(id: string): Promise<AIAgent> {
  const res = await apiClient.get<AIAgent>(`/ai-agents/${id}`)
  return res.data
}

export async function apiCreateAIAgent(data: Partial<AIAgent> & { name: string }): Promise<AIAgent> {
  const res = await apiClient.post<AIAgent>("/ai-agents", data)
  return res.data
}

export async function apiUpdateAIAgent(id: string, data: Partial<AIAgent>): Promise<AIAgent> {
  const res = await apiClient.patch<AIAgent>(`/ai-agents/${id}`, data)
  return res.data
}

export async function apiGetAIAgentTools(agentId: string): Promise<AIAgentTool[]> {
  const res = await apiClient.get<AIAgentTool[]>(`/ai-agents/${agentId}/tools`)
  return res.data
}

export async function apiUpsertAIAgentTool(
  agentId: string,
  data: { tool_name: string; enabled: boolean; configuration?: Record<string, unknown> }
): Promise<AIAgentTool> {
  const res = await apiClient.put<AIAgentTool>(`/ai-agents/${agentId}/tools`, data)
  return res.data
}

// `object` rather than `Record<string, unknown>` so concrete shapes like the
// frontend's FlowNode/FlowEdge (no index signature) are assignable here —
// the backend only reads a handful of known keys off these (see
// app/services/flow_compiler.py) and stores the rest as opaque JSONB.
export interface AgentFlowPayload {
  version: number
  published: boolean
  nodes: object[]
  edges: object[]
}

export async function apiGetAgentFlow(agentId: string): Promise<AgentFlowPayload> {
  const res = await apiClient.get<AgentFlowPayload>(`/ai-agents/${agentId}/flow`)
  return res.data
}

export async function apiSaveAgentFlow(
  agentId: string,
  data: { nodes: object[]; edges: object[]; publish?: boolean }
): Promise<AgentFlowPayload> {
  const res = await apiClient.put<AgentFlowPayload>(`/ai-agents/${agentId}/flow`, data)
  return res.data
}

export async function apiTestAgentChat(
  agentId: string,
  data: {
    messages: { role: "user" | "assistant"; content: string }[]
    nodes?: object[]
    edges?: object[]
  }
): Promise<{ reply: string }> {
  const res = await apiClient.post<{ reply: string }>(`/ai-agents/${agentId}/test-chat`, data)
  return res.data
}

export async function apiGetPhoneNumbers(): Promise<PhoneNumber[]> {
  const res = await apiClient.get<PhoneNumber[]>("/phone-numbers")
  return res.data
}

export async function apiRegisterPhoneNumber(data: {
  e164_number: string
  ai_agent_id?: string | null
  provider?: "twilio" | "exotel"
}): Promise<PhoneNumber> {
  const res = await apiClient.post<PhoneNumber>("/phone-numbers", data)
  return res.data
}

export async function apiGetAvailablePhoneNumbers(country: string = "US", areaCode?: string): Promise<AvailablePhoneNumber[]> {
  const res = await apiClient.get<AvailablePhoneNumber[]>("/phone-numbers/available", {
    params: { country, area_code: areaCode },
  })
  return res.data
}

export async function apiProvisionPhoneNumber(data: {
  phone_number: string
  ai_agent_id?: string | null
}): Promise<PhoneNumber> {
  const res = await apiClient.post<PhoneNumber>("/phone-numbers/provision", data)
  return res.data
}

// --- Blocked Callers ---

export async function apiGetBlockedCallers(): Promise<BlockedCaller[]> {
  const res = await apiClient.get<BlockedCaller[]>("/blocked-callers")
  return res.data
}

export async function apiCreateBlockedCaller(data: {
  e164_number: string
  reason?: string
}): Promise<BlockedCaller> {
  const res = await apiClient.post<BlockedCaller>("/blocked-callers", data)
  return res.data
}

export async function apiDeleteBlockedCaller(id: string): Promise<void> {
  await apiClient.delete(`/blocked-callers/${id}`)
}

// --- WhatsApp ---

export async function apiGetWhatsAppAccounts(): Promise<WhatsAppAccount[]> {
  const res = await apiClient.get<WhatsAppAccount[]>("/whatsapp-accounts")
  return res.data
}

export async function apiUpdateWhatsAppAccount(id: string, data: { ai_agent_id: string | null }): Promise<WhatsAppAccount> {
  return (await apiClient.patch<WhatsAppAccount>(`/whatsapp-accounts/${id}`, data)).data
}

export async function apiDisconnectWhatsAppAccount(id: string): Promise<void> {
  await apiClient.delete(`/whatsapp-accounts/${id}`)
}

export async function apiCreateWhatsAppAccount(data: {
  phone_number_id: string
  waba_id: string
  display_phone_number: string
  access_token: string
}): Promise<WhatsAppAccount> {
  const res = await apiClient.post<WhatsAppAccount>("/whatsapp-accounts", data)
  return res.data
}

// --- Payments ---

export async function apiGetPaymentLinks(): Promise<PaymentLink[]> {
  const res = await apiClient.get<PaymentLink[]>("/payment-links")
  return res.data
}

export async function apiCreatePaymentLink(data: {
  customer_id: string
  amount: number
  currency: "INR" | "USD"
  description: string
}): Promise<PaymentLink> {
  // backend.md documents `amount_inr` (rupees, float); newer builds take
  // `amount` + `currency`. Send both so either contract works.
  const res = await apiClient.post<PaymentLink>("/payment-links", {
    ...data,
    ...(data.currency === "INR" ? { amount_inr: data.amount } : {}),
  })
  return res.data
}

// --- Billing ---

export async function apiGetBillingPlans(): Promise<Plan[]> {
  const res = await apiClient.get<Plan[]>("/billing/plans")
  return res.data
}

export async function apiGetEntitlements(): Promise<Entitlements> {
  const res = await apiClient.get<Entitlements>("/billing/entitlements")
  return res.data
}

export async function apiGetBillingCatalogue(): Promise<TierCatalogueEntry[]> {
  const res = await apiClient.get<TierCatalogueEntry[]>("/billing/catalogue")
  return res.data
}

export async function apiGetBillingSubscription(): Promise<Subscription | null> {
  try {
    const res = await apiClient.get<Subscription>("/billing/subscription")
    return res.data
  } catch (err: unknown) {
    // 404 is valid "no subscription", return null
    if (typeof err === "object" && err !== null && "response" in err) {
      const axiosErr = err as { response?: { status?: number } }
      if (axiosErr.response?.status === 404) {
        return null
      }
    }
    throw err
  }
}

export async function apiCreateBillingSubscription(planCode: string): Promise<Subscription> {
  const res = await apiClient.post<Subscription>("/billing/subscription", { plan_code: planCode })
  return res.data
}

export async function apiCancelBillingSubscription(atPeriodEnd: boolean = true): Promise<Subscription> {
  const res = await apiClient.post<Subscription>("/billing/subscription/cancel", {
    at_period_end: atPeriodEnd,
  })
  return res.data
}

export async function apiGetBillingInvoices(limit: number = 50, offset: number = 0): Promise<Invoice[]> {
  const res = await apiClient.get<Invoice[]>("/billing/invoices", {
    params: { limit, offset },
  })
  return res.data
}

export interface InvoiceCheckout {
  key_id: string | null
  order_id: string | null
  amount_paise: number
  currency: string
  description: string
  paypal_order_id: string | null
  paypal_approve_url: string | null
  /** Dollars PayPal charges for this invoice. An INR invoice is converted; a USD invoice is unchanged. */
  paypal_amount?: string | null
  paypal_currency?: string | null
}

export async function apiCheckoutInvoice(invoiceId: string): Promise<InvoiceCheckout> {
  const res = await apiClient.post<InvoiceCheckout>(`/billing/invoices/${invoiceId}/checkout`)
  return res.data
}

export async function apiConfirmInvoice(invoiceId: string, orderId: string, paymentId: string, signature: string): Promise<Invoice> {
  const res = await apiClient.post<Invoice>(`/billing/invoices/${invoiceId}/confirm`, {
    order_id: orderId,
    payment_id: paymentId,
    signature,
  })
  return res.data
}

export async function apiConfirmInvoicePayPal(invoiceId: string, orderId: string): Promise<Invoice> {
  const res = await apiClient.post<Invoice>(`/billing/invoices/${invoiceId}/paypal`, { order_id: orderId })
  return res.data
}

export async function apiGetCustomerDossier(customerId: string): Promise<{
  calls: { id: string; direction: string; status: string; duration_seconds: number | null; created_at: string }[]
  messages: { id: string; channel: string; direction: string; text: string | null; created_at: string }[]
  tickets: { id: string; subject: string; status: string; priority: string; created_at: string }[]
  consents: { id: string; purpose: string; status: string; source: string; granted_at: string; withdrawn_at: string | null }[]
}> {
  const res = await apiClient.get(`/customers/${customerId}/dossier`)
  return res.data
}

export async function apiGetExotelNumbers(): Promise<{ numbers: { e164: string; name: string }[] }> {
  const res = await apiClient.get("/integrations/exotel/numbers")
  return res.data
}

// --- Billing: platform-admin plan catalog (requires is_platform_admin) ---

export async function apiAdminListPlans(): Promise<PlanAdmin[]> {
  const res = await apiClient.get<PlanAdmin[]>("/billing/admin/plans")
  return res.data
}

export async function apiAdminCreatePlan(data: PlanCreateInput): Promise<PlanAdmin> {
  const res = await apiClient.post<PlanAdmin>("/billing/admin/plans", data)
  return res.data
}

export async function apiAdminUpdatePlan(planId: string, data: PlanUpdateInput): Promise<PlanAdmin> {
  const res = await apiClient.patch<PlanAdmin>(`/billing/admin/plans/${planId}`, data)
  return res.data
}

// --- Workflows ---

export async function apiGetWorkflows(): Promise<Workflow[]> {
  const res = await apiClient.get<Workflow[]>("/workflows")
  return res.data
}

export async function apiGetWorkflow(id: string): Promise<Workflow> {
  const res = await apiClient.get<Workflow>(`/workflows/${id}`)
  return res.data
}

export async function apiCreateWorkflow(data: {
  name: string
  trigger: string
  is_active?: boolean
  definition?: Record<string, unknown>
}): Promise<Workflow> {
  const res = await apiClient.post<Workflow>("/workflows", data)
  return res.data
}

export async function apiUpdateWorkflow(
  id: string,
  data: Partial<Omit<Workflow, "id" | "created_at" | "updated_at">>
): Promise<Workflow> {
  const res = await apiClient.patch<Workflow>(`/workflows/${id}`, data)
  return res.data
}

export async function apiGetWorkflowRuns(workflowId: string): Promise<WorkflowRun[]> {
  const res = await apiClient.get<WorkflowRun[]>(`/workflows/${workflowId}/runs`)
  return res.data
}

// --- Campaigns ---

export async function apiGetCampaigns(): Promise<Campaign[]> {
  const res = await apiClient.get<Campaign[]>("/campaigns")
  return res.data
}

export async function apiPlanCampaign(messages: { role: "user" | "assistant"; content: string }[]): Promise<CampaignPlanReply> {
  const res = await apiClient.post<CampaignPlanReply>("/campaigns/plan", { messages })
  return res.data
}

export async function apiCreateCampaignFromPlan(plan: CampaignPlan): Promise<Campaign> {
  const res = await apiClient.post<Campaign>("/campaigns/from-plan", { plan })
  return res.data
}

export async function apiGetCampaign(id: string): Promise<Campaign> {
  const res = await apiClient.get<Campaign>(`/campaigns/${id}`)
  return res.data
}

export async function apiDraftCampaignEmail(data: {
  instruction: string
  current_subject?: string
  current_body?: string
}): Promise<{ subject: string; body: string }> {
  const res = await apiClient.post<{ subject: string; body: string }>("/campaigns/ai-email", data)
  return res.data
}

export async function apiDraftCampaignSms(data: { instruction: string; current_body: string }): Promise<{ body: string }> {
  const res = await apiClient.post<{ body: string }>("/campaigns/ai-sms", data)
  return res.data
}

export async function apiUpdateCampaign(
  id: string,
  data: {
    name?: string
    email_subject?: string
    email_body?: string
    email_reply_to?: string | null
    sms_body?: string
    scheduled_at?: string | null
  }
): Promise<Campaign> {
  const res = await apiClient.patch<Campaign>(`/campaigns/${id}`, data)
  return res.data
}

export async function apiEnrollCampaign(
  campaignId: string,
  audience: "with_email" | "with_phone" | "tag" = "with_email",
  tags: string[] = []
): Promise<CampaignContact[]> {
  const res = await apiClient.post<CampaignContact[]>(`/campaigns/${campaignId}/enroll`, { audience, tags })
  return res.data
}

export async function apiCreateCampaign(data: {
  name: string
  channel: "voice" | "whatsapp" | "email" | "sms"
  ai_agent_id?: string | null
  whatsapp_template_name?: string | null
  email_subject?: string | null
  email_body?: string | null
  email_reply_to?: string | null
  sms_body?: string | null
  scheduled_at?: string | null
}): Promise<Campaign> {
  const res = await apiClient.post<Campaign>("/campaigns", data)
  return res.data
}

export async function apiGetCampaignContacts(campaignId: string): Promise<CampaignContact[]> {
  const res = await apiClient.get<CampaignContact[]>(`/campaigns/${campaignId}/contacts`)
  return res.data
}

export async function apiAddCampaignContacts(
  campaignId: string,
  customerIds: string[]
): Promise<CampaignContact[]> {
  const res = await apiClient.post<CampaignContact[]>(`/campaigns/${campaignId}/contacts`, {
    customer_ids: customerIds,
  })
  return res.data
}

export async function apiLaunchCampaign(campaignId: string): Promise<Campaign> {
  const res = await apiClient.post<Campaign>(`/campaigns/${campaignId}/launch`)
  return res.data
}

/** Tell the phone company which numbers place automated calls. Voice campaigns need this first. */
export async function apiDeclareCallingNumbers(): Promise<{ a2p_declared_at: string }> {
  const res = await apiClient.post<{ a2p_declared_at: string }>("/campaigns/a2p-declaration")
  return res.data
}

export async function apiPauseCampaign(campaignId: string): Promise<Campaign> {
  const res = await apiClient.post<Campaign>(`/campaigns/${campaignId}/pause`)
  return res.data
}

export async function apiResumeCampaign(campaignId: string): Promise<Campaign> {
  const res = await apiClient.post<Campaign>(`/campaigns/${campaignId}/resume`)
  return res.data
}

// --- Integrations ---

export async function apiGetIntegrations(): Promise<Integration[]> {
  const res = await apiClient.get<Integration[]>("/integrations")
  return res.data
}

/** The workspace's own Resend or Brevo account for customer email. Checked with the provider, saved encrypted. */
export async function apiConnectEmailSender(data: {
  provider: "resend" | "brevo"
  api_key: string
  from_email: string
  from_name?: string
}): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/email-sender", data)
  return res.data
}

export async function apiConnectTwilio(data: { account_sid: string; auth_token: string }): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/twilio", data)
  return res.data
}

export async function apiConnectSarvam(data: { api_key: string }): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/sarvam", data)
  return res.data
}

export async function apiGetProviders(): Promise<ProviderCatalogue> {
  const res = await apiClient.get<ProviderCatalogue>("/integrations/providers")
  return res.data
}

export async function apiSetProviderMode(provider: string, mode: "own" | "managed" | null): Promise<ProviderModeState[]> {
  const res = await apiClient.put<ProviderModeState[]>("/integrations/modes", { provider, mode })
  return res.data
}

export async function apiGetVoiceCloneScript(provider: "elevenlabs" | "sarvam" = "elevenlabs"): Promise<VoiceCloneScript> {
  const res = await apiClient.get<VoiceCloneScript>("/voice-clones/script", { params: { provider } })
  return res.data
}

export async function apiListVoiceClones(): Promise<VoiceClone[]> {
  const res = await apiClient.get<VoiceClone[]>("/voice-clones")
  return res.data
}

export async function apiCreateVoiceClone(form: FormData): Promise<VoiceClone> {
  // The browser sets the multipart boundary itself.
  const res = await apiClient.post<VoiceClone>("/voice-clones", form, { headers: { "Content-Type": undefined } })
  return res.data
}

/** A spoken sample (mp3) of the cloned voice, to hear it before using it on a call. */
export async function apiPreviewVoiceClone(id: string, text?: string): Promise<Blob> {
  const res = await apiClient.post<Blob>(`/voice-clones/${id}/preview`, text ? { text } : {}, { responseType: "blob" })
  return res.data
}

export async function apiDeleteVoiceClone(id: string): Promise<void> {
  await apiClient.delete(`/voice-clones/${id}`)
}

export async function apiConnectElevenLabs(data: { api_key: string; model?: string }): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/elevenlabs", data)
  return res.data
}

export async function apiConnectDeepgram(data: { api_key: string }): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/deepgram", data)
  return res.data
}

export async function apiConnectLlm(data: { preset: string; api_key: string; model?: string; base_url?: string }): Promise<Integration> {
  const res = await apiClient.post<Integration>("/integrations/llm", data)
  return res.data
}

export async function apiGetElevenLabsVoices(): Promise<ElevenLabsVoice[]> {
  const res = await apiClient.get<ElevenLabsVoice[]>("/integrations/elevenlabs/voices")
  return res.data
}

/** What every workspace gets without connecting anything (the platform's Sarvam AI key). */
export async function apiGetTwilioStatus(): Promise<{ ok: boolean; message: string }> {
  const res = await apiClient.get<{ ok: boolean; message: string }>("/integrations/twilio/status")
  return res.data
}

export async function apiGetIncludedServices(): Promise<{ sarvam: boolean }> {
  const res = await apiClient.get<{ sarvam: boolean }>("/integrations/included")
  return res.data
}

export interface ExotelSetup {
  integration: Integration
  /** The private address to paste into the Exotel flow. Shown only when it is created. */
  stream_url: string
  steps: string[]
}

export async function apiConnectExotel(data: {
  account_sid: string
  api_key: string
  api_token: string
  subdomain: "api.exotel.com" | "api.in.exotel.com"
}): Promise<ExotelSetup> {
  const res = await apiClient.post<ExotelSetup>("/integrations/exotel", data)
  return res.data
}

/** Which Exotel flow (App ID) an answered outbound call runs; needed to call from Exotel numbers. */
export async function apiSetExotelOutbound(appId: string): Promise<Integration> {
  const res = await apiClient.put<Integration>("/integrations/exotel/outbound", { app_id: appId })
  return res.data
}

export async function apiNewExotelAddress(): Promise<ExotelSetup> {
  const res = await apiClient.post<ExotelSetup>("/integrations/exotel/stream-address")
  return res.data
}

export async function apiDeleteIntegration(provider: "twilio" | "sarvam" | "exotel" | "elevenlabs" | "deepgram" | "llm" | "email_sender"): Promise<void> {
  await apiClient.delete(`/integrations/${provider}`)
}

// --- Analytics ---

export async function apiGetAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await apiClient.get<AnalyticsOverview>("/analytics/overview")
  return res.data
}

export async function apiGetAnalyticsCalls(fromDate?: string, toDate?: string): Promise<AnalyticsCalls> {
  const res = await apiClient.get<AnalyticsCalls>("/analytics/calls", {
    params: { from_date: fromDate, to_date: toDate },
  })
  return res.data
}

export async function apiGetAnalyticsTickets(fromDate?: string, toDate?: string): Promise<AnalyticsTickets> {
  const res = await apiClient.get<AnalyticsTickets>("/analytics/tickets", {
    params: { from_date: fromDate, to_date: toDate },
  })
  return res.data
}

export async function apiGetAnalyticsCampaigns(): Promise<AnalyticsCampaigns> {
  const res = await apiClient.get<AnalyticsCampaigns>("/analytics/campaigns")
  return res.data
}

// --- Audit Logs ---

export async function apiGetAuditLogs(limit: number = 50, offset: number = 0): Promise<AuditLog[]> {
  const res = await apiClient.get<AuditLog[]>("/audit-logs", {
    params: { limit, offset },
  })
  return res.data
}

// --- Assistant Endpoints ---

export async function apiAssistantChat(data: AssistantChatRequest): Promise<AssistantChatResponse> {
  const res = await apiClient.post<AssistantChatResponse>("/assistant/chat", data)
  return res.data
}

export async function apiGetAssistantConversations(): Promise<AssistantConversationSummary[]> {
  const res = await apiClient.get<AssistantConversationSummary[]>("/assistant/conversations")
  return res.data
}

export async function apiGetAssistantMessages(conversationId: string): Promise<AssistantMessage[]> {
  const res = await apiClient.get<AssistantMessage[]>(`/assistant/conversations/${conversationId}/messages`)
  return res.data
}


// --- Developer platform (see docs/backend-requirements.md) ---

export async function apiListApiKeys(): Promise<ApiKey[]> {
  const res = await apiClient.get<ApiKey[]>("/developer/api-keys")
  return res.data
}

export async function apiCreateApiKey(data: {
  name: string
  mode: "live" | "test"
  scopes: ApiKeyScope[]
  expires_at?: string | null
  allowed_ips?: string[]
}): Promise<ApiKeyCreated> {
  const res = await apiClient.post<ApiKeyCreated>("/developer/api-keys", data)
  return res.data
}

export async function apiRevokeApiKey(id: string): Promise<void> {
  await apiClient.delete(`/developer/api-keys/${id}`)
}

export async function apiListWebhookEndpoints(): Promise<WebhookEndpoint[]> {
  const res = await apiClient.get<WebhookEndpoint[]>("/developer/webhooks")
  return res.data
}

export async function apiCreateWebhookEndpoint(data: {
  url: string
  events: WebhookEvent[]
}): Promise<WebhookEndpointCreated> {
  const res = await apiClient.post<WebhookEndpointCreated>("/developer/webhooks", data)
  return res.data
}

export async function apiUpdateWebhookEndpoint(
  id: string,
  data: { url?: string; events?: WebhookEvent[]; enabled?: boolean }
): Promise<WebhookEndpoint> {
  const res = await apiClient.patch<WebhookEndpoint>(`/developer/webhooks/${id}`, data)
  return res.data
}

export async function apiDeleteWebhookEndpoint(id: string): Promise<void> {
  await apiClient.delete(`/developer/webhooks/${id}`)
}

export async function apiTestWebhookEndpoint(id: string): Promise<WebhookDelivery> {
  const res = await apiClient.post<WebhookDelivery>(`/developer/webhooks/${id}/test`)
  return res.data
}

export async function apiListWebhookDeliveries(limit: number = 50): Promise<WebhookDelivery[]> {
  const res = await apiClient.get<WebhookDelivery[]>("/developer/webhooks/deliveries", {
    params: { limit },
  })
  return res.data
}

export async function apiGetUsage(): Promise<UsageSummary> {
  const res = await apiClient.get<UsageSummary>("/developer/usage")
  return res.data
}

// ---------- Flow Studio testing (real engine, simulated tools) ----------
export type TestMessage = { role: "user" | "assistant"; content: string }
export type TestEvent =
  | { type: "llm"; ms: number; usage?: Record<string, number | null> }
  | { type: "tool"; name: string; arguments: Record<string, unknown>; result: Record<string, unknown>; ms: number }
  | { type: "tool_mode"; name: string; mode: string }
export interface TestVariables {
  caller_name?: string
  caller_phone?: string
  customer?: Record<string, unknown>
  tickets?: unknown[]
}
export interface TestTurnResult {
  reply: string
  node_id: string | null
  node_reason: string
  events: TestEvent[]
  latency_ms: number
  usage: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
  transfer: boolean
  ended: boolean
  greeting: boolean
}
type FlowParts = { nodes?: object[]; edges?: object[] }

export async function apiTestTurn(
  agentId: string,
  data: FlowParts & {
    messages: TestMessage[]
    channel: "voice" | "chat"
    variables?: TestVariables
    start_node_id?: string | null
    current_node_id?: string | null
    /** Tool calls from earlier turns, so the agent knows what it already did. */
    prior_tools?: { name: string; arguments: Record<string, unknown>; result?: Record<string, unknown> }[]
  }
): Promise<TestTurnResult> {
  const res = await apiClient.post<TestTurnResult>(`/ai-agents/${agentId}/test-turn`, data, { timeout: 120_000 })
  return res.data
}

export async function apiTestTrack(
  agentId: string,
  data: FlowParts & { messages: TestMessage[]; previous_node_id?: string | null }
): Promise<{ node_id: string | null; reason: string; ended: boolean }> {
  const res = await apiClient.post(`/ai-agents/${agentId}/test-track`, data, { timeout: 120_000 })
  return res.data
}

export async function apiCreateTestSession(
  agentId: string,
  data: FlowParts & { variables?: TestVariables; start_node_id?: string | null }
): Promise<{ session_id: string; ws_url: string }> {
  const res = await apiClient.post(`/ai-agents/${agentId}/test-sessions`, data)
  return res.data
}

export type TestCheckType = "must_say" | "must_not_say" | "must_call_tool" | "must_not_call_tool" | "must_reach_node" | "must_end" | "judge"
export interface TestCheck {
  type: TestCheckType
  value: string
}
export interface TestCase {
  id?: string
  name: string
  persona: string
  opening: string
  variables: TestVariables
  checks: TestCheck[]
  max_turns: number
  enabled: boolean
  updated_at?: string | null
}
export interface TestRunTurn {
  role: "user" | "assistant"
  content: string
  node_id?: string | null
  node_reason?: string
  events?: TestEvent[]
  latency_ms?: number
  ended?: boolean
  greeting?: boolean
}
export interface TestRun {
  id: string
  case_id: string | null
  case_name: string
  batch_id: string | null
  flow_version: number | null
  status: "queued" | "running" | "passed" | "failed" | "error"
  passed: boolean | null
  results: { check: TestCheck; passed: boolean; detail: string }[]
  transcript: TestRunTurn[]
  total_tokens: number
  duration_ms: number
  error: string | null
  created_at: string | null
}

export async function apiListTestCases(agentId: string): Promise<TestCase[]> {
  return (await apiClient.get<TestCase[]>(`/ai-agents/${agentId}/test-cases`)).data
}
export async function apiSaveTestCase(agentId: string, c: TestCase): Promise<TestCase> {
  const body = { name: c.name, persona: c.persona, opening: c.opening, variables: c.variables, checks: c.checks, max_turns: c.max_turns, enabled: c.enabled }
  const res = c.id
    ? await apiClient.put<TestCase>(`/ai-agents/${agentId}/test-cases/${c.id}`, body)
    : await apiClient.post<TestCase>(`/ai-agents/${agentId}/test-cases`, body)
  return res.data
}
export async function apiDeleteTestCase(agentId: string, caseId: string): Promise<void> {
  await apiClient.delete(`/ai-agents/${agentId}/test-cases/${caseId}`)
}
export async function apiSuggestTestCases(agentId: string, data: FlowParts): Promise<TestCase[]> {
  const res = await apiClient.post<Omit<TestCase, "enabled">[]>(`/ai-agents/${agentId}/test-cases/suggest`, data, { timeout: 120_000 })
  return res.data.map((c) => ({ ...c, enabled: true }))
}
export async function apiStartTestRuns(agentId: string, data: FlowParts & { case_ids?: string[] }): Promise<{ batch_id: string; runs: TestRun[] }> {
  return (await apiClient.post(`/ai-agents/${agentId}/test-runs`, data)).data
}
export async function apiListTestRuns(agentId: string, batchId?: string): Promise<TestRun[]> {
  return (await apiClient.get<TestRun[]>(`/ai-agents/${agentId}/test-runs`, { params: batchId ? { batch_id: batchId } : { limit: 50 } })).data
}


// --- Write with AI ---

export type AiWriteKind = "agent_instructions" | "greeting" | "reply" | "message" | "whatsapp_template" | "note" | "knowledge" | "generic"

export async function apiAiWrite(data: { kind: AiWriteKind; instruction?: string; current_text?: string; context?: Record<string, string> }): Promise<{ text: string }> {
  const res = await apiClient.post<{ text: string }>("/assistant/write", data)
  return res.data
}


// --- Ready-made automations ---

export interface WorkflowRecipe {
  id: string
  title: string
  /** "A call ends and nobody answers" */
  when: string
  /** "A call-back task appears in your Tickets" */
  then: string
  trigger: string
  questions: { key: string; label: string; default: string; choices: { value: string; label: string }[] }[]
}

export async function apiGetWorkflowRecipes(): Promise<WorkflowRecipe[]> {
  const res = await apiClient.get<WorkflowRecipe[]>("/workflows/recipes")
  return res.data
}

export async function apiCreateFromRecipe(data: { recipe: string; answers?: Record<string, string> }): Promise<Workflow> {
  const res = await apiClient.post<Workflow>("/workflows/from-recipe", data)
  return res.data
}
