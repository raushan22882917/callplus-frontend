"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { StatusDot } from "@/components/ui/badge"
import { figure } from "@/components/marketing/studio"
import { apiGetEmailOverview, percent } from "@/lib/api/email-studio"
import type { EmailCampaignStat } from "@/lib/api/email-studio"

function RateBar({ part, whole }: { part: number; whole: number }) {
  const width = whole > 0 ? Math.min(100, (100 * part) / whole) : 0
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="w-10 text-right tabular-nums">{percent(part, whole)}</span>
      <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-border sm:block" aria-hidden>
        <span className="block h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
      </span>
    </div>
  )
}

function Table({ loading, failed, rows }: { loading: boolean; failed: boolean; rows: EmailCampaignStat[] }) {
  const message = loading ? "Loading reports…" : failed ? "Reports could not be loaded." : rows.length === 0 ? "No email campaigns yet." : null
  return (
    <section className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[720px] text-left text-[13px]">
        <thead className="border-b border-border text-[12px] text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Campaign</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right font-medium">Sent</th>
            <th className="px-4 py-3 text-right font-medium">Opened</th>
            <th className="px-4 py-3 text-right font-medium">Clicked</th>
            <th className="px-4 py-3 text-right font-medium">Failed</th>
            <th className="px-4 py-3 text-right font-medium">Waiting</th>
          </tr>
        </thead>
        <tbody>
          {message ? (
            <tr><td className="px-4 py-8 text-muted-foreground" colSpan={7}>{message}</td></tr>
          ) : (
            rows.map((campaign) => (
              <tr key={campaign.id} className="border-b border-border last:border-b-0">
                <td className="px-4 py-3"><Link href={`/campaigns/${campaign.id}`} className="font-medium text-foreground hover:underline">{campaign.name}</Link></td>
                <td className="px-4 py-3"><StatusDot status={campaign.status} /></td>
                <td className="px-4 py-3 text-right tabular-nums">{campaign.sent}</td>
                <td className="px-4 py-3"><RateBar part={campaign.opened} whole={campaign.sent} /></td>
                <td className="px-4 py-3"><RateBar part={campaign.clicked} whole={campaign.sent} /></td>
                <td className="px-4 py-3 text-right tabular-nums">{campaign.failed}</td>
                <td className="px-4 py-3 text-right tabular-nums">{campaign.pending}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  )
}

export default function EmailAnalyticsPage() {
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const rows = overview.data?.campaigns ?? []
  const sent = rows.reduce((sum, row) => sum + row.sent, 0)
  const opened = rows.reduce((sum, row) => sum + row.opened, 0)
  const clicked = rows.reduce((sum, row) => sum + row.clicked, 0)
  const failed = rows.reduce((sum, row) => sum + row.failed, 0)

  return (
    <div>
      <PageHeader title="Reports" description="Who each email campaign reached, who opened it, and who clicked." />
      <StatStrip
        items={[
          { label: "Sent", value: figure(overview.isLoading, overview.isError, sent), hint: failed ? `${failed} failed` : undefined },
          { label: "Open rate", value: figure(overview.isLoading, overview.isError, percent(opened, sent)), hint: `${opened} people` },
          { label: "Click rate", value: figure(overview.isLoading, overview.isError, percent(clicked, sent)), hint: `${clicked} people` },
          { label: "Campaigns", value: figure(overview.isLoading, overview.isError, rows.length) },
        ]}
      />
      <Table loading={overview.isLoading} failed={overview.isError} rows={rows} />
      <p className="mt-3 max-w-prose text-[12.5px] leading-snug text-muted-foreground">
        Opens are an estimate: some mail apps load images before anyone reads the email, and some block them. Clicks are exact. Each person counts once per campaign.
      </p>
    </div>
  )
}
