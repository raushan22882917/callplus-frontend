"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { apiGetIntegrations, apiGetProviders, apiGetWhatsAppAccounts } from "@/lib/api/endpoints"
import { apiGetConnectionHealth, type HealthResult } from "@/lib/api/connection-health"
import { useOAuthHub } from "@/components/integrations/oauth-connections"
import { oauthName, oauthStatus } from "@/components/integrations/hub/oauth-card"
import { useAuthStore } from "@/lib/stores/auth-store"
import { OAUTH_CATEGORY, verifiedStatus, type HubEntry, type HubStatus } from "@/lib/integrations-hub"

type Spec = Omit<HubEntry, "status">

/** The things you connect with a key or a link, not a sign-in. */
const STATIC: Spec[] = [
  { id: "twilio", name: "Twilio", category: "phone", summary: "Your own Twilio account for numbers, outbound calls and recordings.", keywords: ["voice", "sip", "trunk", "calls", "carrier", "sms"] },
  { id: "exotel", name: "Exotel (India)", category: "phone", summary: "Indian +91 numbers answered by your AI agent.", keywords: ["india", "indian", "number", "ivr", "carrier", "virtual"] },
  { id: "sarvam", name: "Sarvam AI", category: "ai", summary: "Indian-language speech and replies, included in your plan or with your own key.", keywords: ["hindi", "speech", "voice", "tts", "stt", "indic", "language"] },
  { id: "deepgram", name: "Deepgram", category: "ai", summary: "Understands callers in 30+ languages.", keywords: ["speech", "listen", "stt", "transcribe", "world", "abroad"] },
  { id: "elevenlabs", name: "ElevenLabs", category: "ai", summary: "Natural voices, including your own cloned voice.", keywords: ["voice", "tts", "clone", "speak", "world"] },
  { id: "llm", name: "Your language model", category: "ai", summary: "Claude, OpenAI, Gemini, Groq or any OpenAI-compatible model writes the replies.", keywords: ["claude", "anthropic", "openai", "gpt", "gemini", "groq", "llm", "model", "chatgpt"] },
  { id: "email_sender", name: "Email sending key", category: "email", summary: "Send campaign and follow-up email from your own Resend or Brevo account.", keywords: ["resend", "brevo", "smtp", "api key", "sender", "newsletter", "domain"] },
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
  const providers = useQuery({ queryKey: ["providers", tenantId], queryFn: apiGetProviders, enabled: !!tenantId })
  const whatsapp = useQuery({ queryKey: ["whatsapp-accounts", tenantId], queryFn: apiGetWhatsAppAccounts, enabled: !!tenantId })
  // Asks each provider whether it still accepts the saved details. The server keeps the answer for five minutes.
  const health = useQuery({ queryKey: ["connection-health", tenantId], queryFn: () => apiGetConnectionHealth(), enabled: !!tenantId, staleTime: 5 * 60_000, retry: 1 })
  const oauth = useOAuthHub()

  const list = integrations.data ?? []
  const find = (provider: string) => list.find((i) => i.provider === provider)
  const modes = providers.data?.modes ?? []
  const modeOf = (id: string) => modes.find((m) => m.provider === id)
  const healthOf = (id: string): HealthResult | undefined => health.data?.results.find((r) => r.id === id)
  // While the check runs, saved things say "Checking". If the check itself fails, they say "not verified", never "connected".
  const checking = health.isLoading
  const status = (id: string, saved: boolean): HubStatus => verifiedStatus(saved, checking, healthOf(id))

  const statusOf = (id: string): HubStatus => {
    switch (id) {
      case "twilio":
      case "exotel":
      case "email_sender":
        return status(id, !!find(id))
      case "sarvam":
        if (find("sarvam")) return status("sarvam", true)
        return modeOf("sarvam")?.using === "managed" ? "included" : "available"
      case "deepgram":
      case "elevenlabs":
        return status(id, !!modeOf(id)?.own_connected)
      case "llm":
        return status("llm", !!providers.data?.llm?.connected)
      case "whatsapp":
        return status("whatsapp", (whatsapp.data?.length ?? 0) > 0)
      default:
        return "available"
    }
  }

  const oauthEntryStatus = (key: string, p: NonNullable<typeof oauth.providers.data>[number]): HubStatus => oauthStatus(p, healthOf(`oauth:${key}`), checking)

  const entries: HubEntry[] = [
    ...STATIC.map((s) => ({ ...s, status: statusOf(s.id) })),
    ...(oauth.providers.data ?? []).map((p): HubEntry => ({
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
    modeOf,
    statusOf,
    healthOf,
    whatsappAccounts: whatsapp.data ?? [],
    checkedAt: health.data?.checked_at,
    checking,
    loading: integrations.isLoading || providers.isLoading || oauth.providers.isLoading,
    refetch: () => {
      integrations.refetch()
      providers.refetch()
      whatsapp.refetch()
      oauth.providers.refetch()
      return recheck()
    },
  }
}
