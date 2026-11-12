"use client"

import Link from "next/link"
import { ExternalLink, MessageCircle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import { useWhatsAppSignup } from "@/components/integrations/whatsapp-signup"
import type { WhatsAppAccount } from "@/lib/types/api"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"

/** WhatsApp Business: sign in with Facebook and pick a number (Meta's Embedded Signup), then manage numbers on the WhatsApp page. */
export function WhatsAppCard({ accounts, status, verification, canManage }: { accounts: WhatsAppAccount[]; status: HubStatus; verification?: HealthResult; canManage: boolean }) {
  const { config, ready, busy, pin, start } = useWhatsAppSignup(canManage)
  const connected = accounts.length > 0
  return (
    <IntegrationCard
      id="whatsapp"
      icon={MessageCircle}
      tint="bg-emerald-100 text-emerald-700"
      name="WhatsApp Business"
      tag="Official Meta Cloud API"
      status={status}
      statusLabel={status === "connected" ? `Connected · ${accounts.length} number${accounts.length === 1 ? "" : "s"}` : undefined}
      verification={verification}
      note={!config.isLoading && !ready ? "Sign-in with Facebook is not switched on for this platform yet. You can still add a number by hand on the WhatsApp page." : "Takes about 5 minutes. You need your Facebook login and the phone you will use."}
      actions={
        <>
          {canManage && ready ? (
            <Button size="sm" className="text-xs" disabled={busy} onClick={start}>
              {busy ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              {connected ? "Add another number" : "Continue with Facebook"}
            </Button>
          ) : null}
          <Button size="sm" variant={connected || !ready ? "default" : "outline"} className="text-xs" asChild>
            <Link href="/whatsapp">
              {connected ? "Manage numbers" : "Set up by hand"} <ExternalLink className="h-3 w-3" />
            </Link>
          </Button>
        </>
      }
    >
      <p>Send and receive WhatsApp messages, appointment reminders and broadcasts. Your AI agent can answer customers there.</p>
      {connected ? (
        <ul className="space-y-0.5 text-[12px] text-stone-700">
          {accounts.slice(0, 3).map((a) => (
            <li key={a.id} className="font-mono">{a.display_phone_number}</li>
          ))}
          {accounts.length > 3 ? <li className="text-muted-foreground">and {accounts.length - 3} more</li> : null}
        </ul>
      ) : null}
      {pin ? (
        <p className="rounded-lg border border-amber-300/60 bg-amber-50 p-2.5 text-[12px] text-amber-900">
          Two-step verification PIN for this number: <code className="font-mono">{pin}</code>. Save it now. It is not shown again.
        </p>
      ) : null}
    </IntegrationCard>
  )
}
