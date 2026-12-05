"use client"

import { Calendar, Cloud, Hash, KeyRound, Mail, MailCheck, RefreshCw, ShoppingBag, Target, Unplug, Users, type LucideIcon } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { FeatureChips, IntegrationCard } from "@/components/integrations/hub/integration-card"
import { ExpiryNote, PICK_LABEL, SelectionSummary, type OAuthHub } from "@/components/integrations/oauth-connections"
import type { OAuthProvider, OAuthProviderKey } from "@/lib/api/oauth"
import { verifiedStatus, type HubStatus } from "@/lib/integrations-hub"
import type { HealthResult } from "@/lib/api/connection-health"
import { formatDate } from "@/lib/utils"

const LOOK: Record<OAuthProviderKey, { icon: LucideIcon; tint: string; name: string }> = {
  google: { icon: Calendar, tint: "bg-blue-100 text-blue-700", name: "Google Calendar" },
  gmail: { icon: MailCheck, tint: "bg-red-100 text-red-700", name: "Gmail" },
  microsoft: { icon: Mail, tint: "bg-sky-100 text-sky-700", name: "Microsoft 365" },
  salesforce: { icon: Cloud, tint: "bg-sky-100 text-sky-700", name: "Salesforce" },
  hubspot: { icon: Target, tint: "bg-orange-100 text-orange-700", name: "HubSpot" },
  zoho: { icon: Users, tint: "bg-red-100 text-red-700", name: "Zoho CRM" },
  slack: { icon: Hash, tint: "bg-violet-100 text-violet-700", name: "Slack" },
  shopify: { icon: ShoppingBag, tint: "bg-emerald-100 text-emerald-700", name: "Shopify" },
}

const FEATURE_TEXT: Record<string, string> = {
  calendar_sync: "Appointments sync to your calendar",
  busy_blocking: "Hides slots when you are busy",
  mail: "Send and read email",
  ai_email: "AI agents can email customers",
  crm_push: "New leads go to your CRM",
  notifications: "Alerts in a channel",
  orders: "Agents look up orders",
}

export const oauthName = (p: OAuthProvider) => LOOK[p.provider]?.name ?? p.label

/** What the page should say about a sign-in connection: what we have on file, then what the provider said. */
export function oauthStatus(p: OAuthProvider, result?: HealthResult, loading = false): HubStatus {
  // Sign-in may be off for the platform, but a pasted token still works.
  if (!p.connected) return p.configured || p.token_supported ? "available" : "unavailable"
  if (p.needs_reconnect || p.status === "error" || p.status === "expired" || p.status === "revoked") return "attention"
  return verifiedStatus(true, loading, result)
}

export function OAuthProviderCard({ p, hub, status, verification }: { p: OAuthProvider; hub: OAuthHub; status: HubStatus; verification?: HealthResult }) {
  const look = LOOK[p.provider] ?? { icon: Cloud, tint: "bg-stone-200 text-stone-700", name: p.label }
  const starting = hub.authorize.isPending && hub.authorize.variables?.provider === p.provider
  const who = p.account_email || p.account_label
  return (
    <IntegrationCard
      id={`oauth-${p.provider}`}
      icon={look.icon}
      tint={look.tint}
      name={look.name}
      tag={p.category}
      status={status}
      statusLabel={status === "attention" && p.needs_reconnect ? "Reconnect needed" : undefined}
      verification={verification}
      note={
        status === "unavailable"
          ? "Your platform administrator needs to add this provider's app credentials before you can connect."
          : p.via_token
            ? "Connected with an API token you pasted. It is stored encrypted."
            : p.token_supported && !p.configured
              ? "Sign-in is not switched on for this platform, but you can connect with an API token."
              : "Sign in and approve. Nothing to copy. You can disconnect any time."
      }
      actions={
        !hub.canManage ? null : !p.connected ? (
          <>
            <Button size="sm" className="text-xs" disabled={!p.configured || starting} onClick={() => hub.begin(p)}>
              {starting ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Continue with {p.label}
            </Button>
            {p.token_supported ? (
              <Button size="sm" variant={p.configured ? "ghost" : "default"} className="text-xs" onClick={() => hub.openToken(p)}>
                <KeyRound className="h-3.5 w-3.5" /> Use an API token
              </Button>
            ) : null}
          </>
        ) : (
          <>
            {p.resources_kind && !p.needs_reconnect ? (
              <Button size="sm" variant="outline" className="text-xs" onClick={() => hub.setPicking(p.provider)}>
                {PICK_LABEL[p.resources_kind]}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant={status === "attention" ? "default" : "outline"}
              className="text-xs"
              disabled={!p.via_token && !p.configured}
              onClick={() => (p.via_token ? hub.openToken(p) : hub.begin(p))}
            >
              <RefreshCw className="h-3.5 w-3.5" /> {p.via_token ? "Replace token" : "Reconnect"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-destructive hover:text-destructive"
              disabled={hub.disconnect.isPending && hub.disconnect.variables === p.provider}
              onClick={() => window.confirm(`Disconnect ${p.label}? Features that use it will stop working.`) && hub.disconnect.mutate(p.provider)}
            >
              <Unplug className="h-3.5 w-3.5" /> Disconnect
            </Button>
          </>
        )
      }
    >
      <p>{p.description}</p>
      <FeatureChips items={p.features.map((f) => FEATURE_TEXT[f] ?? f)} />
      {p.connected ? (
        <div className="space-y-0.5 text-[12px]">
          {who ? <p className="text-stone-700">Connected as <span className="font-medium">{who}</span>{p.connected_at ? ` on ${formatDate(p.connected_at)}` : ""}</p> : null}
          <p><SelectionSummary p={p} /></p>
          <p><ExpiryNote p={p} /></p>
          {p.last_error && status === "attention" ? <p className="break-words text-destructive">{p.last_error}</p> : null}
        </div>
      ) : null}
    </IntegrationCard>
  )
}
