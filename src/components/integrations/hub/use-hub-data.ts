"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { apiGetIntegrations, apiGetWhatsAppAccounts } from "@/lib/api/endpoints"
import { apiGetConnectionHealth, type HealthResult } from "@/lib/api/connection-health"
import { apiGetSmsSetup } from "@/lib/api/sms"
import { useOAuthHub } from "@/components/integrations/oauth-connections"
import { oauthName, oauthStatus } from "@/components/integrations/hub/oauth-card"
import { useAuthStore } from "@/lib/stores/auth-store"
import { OAUTH_CATEGORY, verifiedStatus, type HubEntry, type HubStatus } from "@/lib/integrations-hub"

type Spec = Omit<HubEntry, "status">

/** The things you connect with a key or a link, not a sign-in. */
const STATIC: Spec[] = [
  { id: "vobiz", name: "Vobiz (India)", category: "phone", summary: "Indian +91 numbers answered by your AI agent via Vobiz.", keywords: ["vobiz", "india", "indian", "number", "carrier", "virtual"] },
  { id: "sarvam", name: "Sarvam AI", category: "ai", summary: "Indian-language speech on every call, included by CallPlus.", keywords: ["hindi", "speech", "voice", "tts", "stt", "indic", "language"] },
  { id: "email_sender", name: "Email sending key", category: "email", summary: "Send campaign and follow-up email from your own Resend or Brevo account.", keywords: ["resend", "brevo", "smtp", "api key", "sender", "newsletter", "domain"] },
  { id: "sms", name: "SMS", category: "messaging", summary: "Reminders, follow-ups and post-call texts through your Vobiz account.", keywords: ["sms", "text", "vobiz", "dlt", "message", "reminder"] },
  { id: "whatsapp", name: "WhatsApp Business", category: "messaging", summary: "Official WhatsApp numbers, messages and reminders.", keywords: ["meta", "facebook", "waba", "chat", "message"] },
  { id: "api", name: "API and webhooks", category: "developers", summary: "API keys and signed webhooks to connect anything else.", keywords: ["zapier", "make", "automation", "rest", "developer", "key", "custom"] },
]

/**
 * Everything the hub shows, with a state for each: connected, needs attention, not connected, or not offered
 * on this platform yet. One place, so the counts, the filters and the cards always agree.
 */
export function useHubData() {
  const qc = useQueryClient()
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const integrations = useQuery({ queryKey: ["integrations", tenantId], queryFn: apiGetIntegrations, enabled: !!tenantId })
  const whatsapp = useQuery({ queryKey: ["whatsapp-accounts", tenantId], queryFn: apiGetWhatsAppAccounts, enabled: !!tenantId })
  const sms = useQuery({ queryKey: ["sms-setup"], queryFn: apiGetSmsSetup, enabled: !!tenantId, retry: 1 })
  // Asks each provider whether it still accepts the saved details. The server keeps the answer for five minutes.
  const health = useQuery({ queryKey: ["connection-health", tenantId], queryFn: () => apiGetConnectionHealth(), enabled: !!tenantId, staleTime: 5 * 60_000, retry: 1 })
  const oauth = useOAuthHub()

  const list = integrations.data ?? []
  const find = (provider: string) => list.find((i) => i.provider === provider)
  const healthOf = (id: string): HealthResult | undefined => health.data?.results.find((r) => r.id === id)
  // While the check runs, saved things say "Checking". If the check itself fails, they say "not verified", never "connected".
  const checking = health.isLoading
  const status = (id: string, saved: boolean): HubStatus => verifiedStatus(saved, checking, healthOf(id))

  const statusOf = (id: string): HubStatus => {
    switch (id) {
      case "vobiz":
      case "email_sender":
        return status(id, !!find(id))
      case "sarvam":
        // CallPlus's Sarvam is the only speech provider, so it is always part of the plan.
        return "included"
      case "whatsapp":
        return status("whatsapp", (whatsapp.data?.length ?? 0) > 0)
      case "sms":
        if (sms.isLoading) return "checking"
        return sms.data?.sender && sms.data.account ? (sms.data.enabled ? "connected" : "attention") : "available"
      default:
        return "available"
    }
  }

  const oauthEntryStatus = (key: string, p: NonNullable<typeof oauth.providers.data>[number]): HubStatus => oauthStatus(p, healthOf(`oauth:${key}`), checking)

  const entries: HubEntry[] = [
    ...STATIC.map((s) => ({ ...s, status: statusOf(s.id) })),
    ...(oauth.providers.data ?? [])
      .filter((p) => p.connected || p.configured)
      .map((p): HubEntry => ({
      id: `oauth:${p.provider}`,
      name: oauthName(p),
      category: OAUTH_CATEGORY[p.provider] ?? "email",
      summary: p.description,
      keywords: [p.label, p.category, ...p.features, "sign in", "oauth"],
      status: oauthEntryStatus(p.provider, p),
    })),
  ]

  const recheck = async () => {
    // Ask the providers again now, instead of waiting for the five minutes to pass.
    try {
      qc.setQueryData(["connection-health", tenantId], await apiGetConnectionHealth(true))
    } catch {
      qc.invalidateQueries({ queryKey: ["connection-health"] })
    }
  }

  return {
    entries,
    oauth,
    integrations: list,
    statusOf,
    healthOf,
    whatsappAccounts: whatsapp.data ?? [],
    smsSetup: sms.data,
    checkedAt: health.data?.checked_at,
    checking,
    loading: integrations.isLoading || oauth.providers.isLoading,
    refetch: () => {
      integrations.refetch()
      whatsapp.refetch()
      oauth.providers.refetch()
      return recheck()
    },
  }
}
