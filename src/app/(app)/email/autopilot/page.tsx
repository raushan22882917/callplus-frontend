"use client"

import { AutopilotCard } from "@/components/email/autopilot-card"
import { PageHeader } from "@/components/app/page-header"
import { useAuthStore } from "@/lib/stores/auth-store"

export default function EmailAutopilotPage() {
  const canManage = useAuthStore((s) => s.hasPermission("campaigns.manage"))
  return (
    <div className="max-w-3xl">
      <PageHeader title="Autopilot" description="Let the AI write and time a weekly email. Opt-outs, consent and your plan limits are still checked on every send." askAi="Help me decide what my weekly autopilot email should be about." />
      <AutopilotCard canManage={canManage} />
    </div>
  )
}
