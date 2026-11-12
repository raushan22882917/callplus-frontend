"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { CalendarMark, MonthBoard, dayKey } from "@/components/marketing/studio"
import { apiGetEmailOverview } from "@/lib/api/email-studio"

export default function EmailCalendarPage() {
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const [cursor, setCursor] = React.useState(() => new Date())
  const marks: CalendarMark[] = (overview.data?.campaigns ?? [])
    .filter((campaign) => campaign.scheduled_at)
    .map((campaign) => ({
      id: campaign.id,
      day: dayKey(new Date(campaign.scheduled_at as string)),
      label: campaign.name,
      href: `/campaigns/${campaign.id}`,
    }))

  return (
    <div>
      <PageHeader
        title="Calendar"
        description="Email campaigns that have a send time."
        actions={<Link href="/campaigns?channel=email" className="text-[13px] font-medium text-primary hover:underline">New campaign</Link>}
      />
      {overview.isError ? (
        <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">The calendar could not be loaded.</p>
      ) : (
        <MonthBoard cursor={cursor} onChange={setCursor} marks={marks} empty={overview.isLoading ? "Loading the calendar…" : "No campaign is scheduled this month."} />
      )}
    </div>
  )
}
