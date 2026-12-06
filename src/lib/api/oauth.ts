import { apiClient } from "@/lib/api/client"

// Per-tenant OAuth: the platform owns one OAuth app per provider; each business
// authorizes it and its tokens are stored encrypted server-side (never sent here).

export type OAuthProviderKey =
  | "google"
  | "gmail"
  | "salesforce"
  | "hubspot"
  | "zoho"
  | "slack"
  | "shopify"

export type OAuthStatus = "connected" | "expired" | "revoked" | "error"
export type OAuthResourcesKind = "calendars" | "channels" | null

export interface OAuthProvider {
  provider: OAuthProviderKey
  label: string
  category: string
  description: string
  /** The platform has client credentials for this provider. */
  configured: boolean
  connected: boolean
  status: OAuthStatus | null
  account_label: string | null
  account_email: string | null
  scopes: string[]
  expires_at: string | null
  /** False when the token cannot renew itself (e.g. Meta): show the expiry. */
  auto_refresh: boolean
  needs_reconnect: boolean
  last_error: string | null
  connected_at: string | null
  features: string[]
  /** Optional scope bundles, e.g. ["sheets"] for Google. */
  options: string[]
  requires_shop: boolean
  resources_kind: OAuthResourcesKind
  selected: OAuthSelection | null
  redirect_uri: string
  supports_login: boolean
  /** An API token can be pasted instead of signing in (HubSpot, Shopify, Slack). It works even when sign-in is not switched on. */
  token_supported: boolean
  token_label: string | null
  token_steps: string | null
  token_url: string | null
  token_placeholder: string | null
  /** The saved connection was made with a pasted token, not a sign-in. */
  via_token: boolean
}

export interface OAuthSelection {
  calendar_id?: string
  calendar_name?: string
  block_busy?: boolean
  channel_id?: string
  channel_name?: string
  events?: string[]
}

export interface OAuthResourceItem {
  id: string
  name: string
  primary: boolean
  detail: string | null
}

export interface OAuthResources {
  kind: "calendars" | "channels" | "none"
  items: OAuthResourceItem[]
  selected: OAuthSelection | null
}

export interface OAuthSelectBody {
  resource_id?: string
  block_busy?: boolean
  events?: string[]
}

export interface WhatsAppSignupConfig {
  configured: boolean
  app_id: string
  config_id: string
  graph_api_version: string
}

export interface WhatsAppSignupResult {
  id: string
  phone_number_id: string
  waba_id: string
  display_phone_number: string
  registration_pin: string | null
}

export const SLACK_EVENT_OPTIONS = [
  { value: "ticket.created", label: "New ticket" },
  { value: "sla.breached", label: "SLA breached" },
  { value: "call.ended", label: "Call ended" },
  { value: "campaign.completed", label: "Campaign completed" },
]

export const OAUTH_OPTION_LABELS: Record<string, string> = {
  sheets: "Also allow Google Sheets",
}

/** Every sign-in provider the app knows how to show. Anything else the API sends is left out of the hub. */
const OAUTH_PROVIDER_KEYS: readonly string[] = ["google", "gmail", "salesforce", "hubspot", "zoho", "slack", "shopify"] satisfies OAuthProviderKey[]

export const apiOAuthProviders = async () =>
  (await apiClient.get<OAuthProvider[]>("/oauth/providers")).data.filter((p) => OAUTH_PROVIDER_KEYS.includes(p.provider))

/** Starts the consent flow; the caller redirects the browser to `authorization_url`. */
export const apiOAuthAuthorize = async (
  provider: OAuthProviderKey,
  body: { return_url?: string; options?: string[]; shop?: string } = {}
) =>
  (
    await apiClient.post<{ authorization_url: string; expires_in: number }>(
      `/oauth/${provider}/authorize`,
      { return_url: "/integrations", ...body }
    )
  ).data

/** Connects with a pasted API token. The server checks it with the provider, then saves it encrypted. */
export const apiOAuthConnectToken = async (provider: OAuthProviderKey, body: { token: string; shop?: string }) =>
  (await apiClient.post<{ provider: string; account_label: string | null }>(`/oauth/${provider}/token`, body)).data

export const apiOAuthDisconnect = async (provider: OAuthProviderKey) => {
  await apiClient.delete(`/oauth/${provider}`)
}

export const apiOAuthResources = async (provider: OAuthProviderKey) =>
  (await apiClient.get<OAuthResources>(`/oauth/${provider}/resources`)).data

export const apiOAuthSelect = async (provider: OAuthProviderKey, body: OAuthSelectBody) =>
  (await apiClient.post<{ selected: OAuthSelection }>(`/oauth/${provider}/select`, body)).data

export const apiWhatsAppSignupConfig = async () =>
  (await apiClient.get<WhatsAppSignupConfig>("/oauth/whatsapp/config")).data

export const apiWhatsAppEmbeddedSignup = async (body: {
  code: string
  phone_number_id: string
  waba_id: string
  pin?: string
}) => (await apiClient.post<WhatsAppSignupResult>("/oauth/whatsapp/embedded-signup", body)).data

/** Which "Sign in with ..." buttons the login page may show (public endpoint). */
export const apiOAuthLoginProviders = async () =>
  (await apiClient.get<{ providers: string[] }>("/auth/oauth/providers")).data.providers.filter((p): p is "google" => p === "google")

export const oauthLoginUrl = (provider: "google", tenantSlug?: string) => {
  const base = apiClient.defaults.baseURL ?? ""
  const q = tenantSlug ? `?tenant_slug=${encodeURIComponent(tenantSlug)}` : ""
  return `${base}/auth/oauth/${provider}/login${q}`
}

/** The sign-up form's button. A first sign-in creates the workspace (named `companyName` if given); an email that
 *  already has an account is simply signed in. */
export const oauthSignupUrl = (provider: "google", companyName?: string) => {
  const base = apiClient.defaults.baseURL ?? ""
  const q = new URLSearchParams({ mode: "signup" })
  if (companyName && companyName.trim().length >= 2) q.set("company_name", companyName.trim().slice(0, 120))
  return `${base}/auth/oauth/${provider}/login?${q.toString()}`
}

export const apiPushLeadToCrm = async (leadId: string, provider?: string) =>
  (
    await apiClient.post<Array<{ provider: string; ok: boolean; detail: string }>>(
      `/crm/leads/${leadId}/push-to-crm`,
      provider ? { provider } : {}
    )
  ).data

// Friendly text for the ?error=<code> the callback redirects with.
export const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "You cancelled the authorization.",
  state_expired: "The authorization link expired. Please try again.",
  state_replayed: "That authorization link was already used. Please start again.",
  invalid_state: "The authorization could not be verified. Please try again.",
  token_exchange_failed: "The provider rejected the authorization. Please try again.",
  invalid_hmac: "The Shopify response could not be verified.",
  provider_not_configured: "This provider is not enabled on the platform yet.",
  invalid_zoho_domain: "Zoho returned an unexpected data centre.",
  invalid_token: "The provider did not accept that token.",
  server_error: "Something went wrong while connecting. Please try again.",
}
