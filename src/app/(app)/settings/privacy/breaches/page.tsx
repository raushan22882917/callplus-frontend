"use client"


import { useAuthStore } from "@/lib/stores/auth-store"
import { BreachesPanel } from "@/components/privacy/breaches-panel"

import { PageTitle } from "@/components/app/page-header"
export default function Page() {
  const canManage = useAuthStore((s) => s.hasPermission("settings.manage"))
  return (
    <div className="max-w-3xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/settings/privacy", label: "Privacy" }} title="Breach register" description={<>Record incidents and track what you owe the Data Protection Board and the people affected.</>} /></div>
      {canManage ? (
        <BreachesPanel />
      ) : (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          This page requires the settings.manage permission. Ask an Owner or Admin.
        </p>
      )}
    </div>
  )
}
