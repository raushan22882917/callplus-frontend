"use client"

import { Sparkles } from "lucide-react"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import type { HealthResult } from "@/lib/api/connection-health"
import type { HubStatus } from "@/lib/integrations-hub"

/** Sarvam: CallPlus's own account hears and speaks on every call. There is nothing to connect. */
export function SarvamCard({ status, verification }: { status: HubStatus; verification?: HealthResult }) {
  return (
    <IntegrationCard
      id="sarvam"
      icon={Sparkles}
      tint="bg-violet-100 text-violet-700"
      name="Sarvam AI"
      tag="Indian-language speech, included"
      status={status}
      verification={verification}
    >
      <p>
        CallPlus&apos;s Sarvam account hears callers and speaks back in 22 Indian languages on every call. There is nothing to set up,
        and each AI minute comes out of your plan or wallet.
      </p>
    </IntegrationCard>
  )
}
