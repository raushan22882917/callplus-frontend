"use client"


import { useAuthStore } from "@/lib/stores/auth-store"
import { SessionsCard } from "@/components/platform/sessions-card"
import { TwoFactorCard } from "@/components/platform/two-factor-card"
import { AccessCard, DataRightsCard, PrivacyCard, RetentionCard, SsoCard } from "@/components/platform/security-cards"

import { PageTitle } from "@/components/app/page-header"
export default function SecuritySettingsPage() {
  const canManage = useAuthStore((s) => s.hasPermission("settings.manage"))

  return (
    <div className="max-w-3xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/settings", label: "Settings" }} title="Security and privacy" description={<>Account protection, access control, data privacy and compliance for this workspace.</>} /></div>

      <TwoFactorCard />
      <SessionsCard />

      {canManage ? (
        <>
          <AccessCard />
          <PrivacyCard />
          <RetentionCard />
          <SsoCard />
          <DataRightsCard />
        </>
      ) : (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          Workspace security settings require the settings.manage permission. Ask an Owner or Admin.
        </p>
      )}
    </div>
  )
}
