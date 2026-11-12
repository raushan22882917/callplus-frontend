"use client"

import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { CampaignResults, figure } from "@/components/marketing/studio"
import { apiGetEmailOverview } from "@/lib/api/email-studio"

export default function EmailAnalyticsPage() {
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const rows = overview.data?.campaigns ?? []
  const sent = rows.reduce((sum, row) => sum + row.sent, 0)
  const failed = rows.reduce((sum, row) => sum + row.failed, 0)
  const waiting = rows.reduce((sum, row) => sum + row.pending, 0)

  return (
    <div>
      <PageHeader title="Reports" description="How many people each email campaign reached, and how many failed. Opens and clicks are not tracked." />
      <StatStrip
        items={[
          { label: "Sent", value: figure(overview.isLoading, overview.isError, sent) },
          { label: "Failed", value: figure(overview.isLoading, overview.isError, failed) },
          { label: "Waiting", value: figure(overview.isLoading, overview.isError, waiting) },
          { label: "Campaigns", value: figure(overview.isLoading, overview.isError, rows.length) },
        ]}
      />
      <CampaignResults loading={overview.isLoading} failed={overview.isError} rows={rows} empty="No email campaigns yet." />
    </div>
  )
}
