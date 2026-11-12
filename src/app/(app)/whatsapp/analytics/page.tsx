"use client"

import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { CampaignResults, figure } from "@/components/marketing/studio"
import { apiGetWhatsAppOverview } from "@/lib/api/whatsapp-studio"

const DELIVERY = [
  { key: "sent", label: "Accepted" },
  { key: "delivered", label: "Delivered" },
  { key: "read", label: "Read" },
  { key: "failed", label: "Failed" },
]

export default function WhatsAppAnalyticsPage() {
  const overview = useQuery({ queryKey: ["whatsapp-overview"], queryFn: apiGetWhatsAppOverview })
  const delivery = overview.data?.delivery ?? {}

  return (
    <div>
      <PageHeader title="Reports" description="Broadcast results, plus delivery as WhatsApp reported it. Opens and clicks are not tracked." />
      <section className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {DELIVERY.map((item) => (
          <div key={item.key} className="rounded-2xl border border-border bg-card px-4 py-3">
            <p className="text-[12.5px] text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-[22px] font-medium tabular-nums text-foreground">{figure(overview.isLoading, overview.isError, delivery[item.key] ?? 0)}</p>
            <p className="mt-1 text-[12px] text-muted-foreground">Outbound WhatsApp messages</p>
          </div>
        ))}
      </section>
      <CampaignResults
        loading={overview.isLoading}
        failed={overview.isError}
        rows={overview.data?.campaigns ?? []}
        empty="No WhatsApp campaigns yet."
      />
    </div>
  )
}
