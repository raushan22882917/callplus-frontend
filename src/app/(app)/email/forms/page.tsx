"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { figure } from "@/components/marketing/studio"
import { apiGetWidgetLeadSummary, apiListWidgetLeads } from "@/lib/api/widget-leads"

import { EmptyNotice } from "@/components/app/empty-state"
export default function EmailFormsPage() {
  const summary = useQuery({ queryKey: ["widget-leads", "summary"], queryFn: () => apiGetWidgetLeadSummary(30) })
  const leads = useQuery({ queryKey: ["widget-leads", "email"], queryFn: () => apiListWidgetLeads({}, 50) })
  const withEmail = (leads.data ?? []).filter((lead) => lead.email)

  return (
    <div>
      <PageHeader
        title="Forms"
        description="People who left their details on the website chat."
        actions={<Link href="/channels/widget" className="text-[13px] font-medium text-primary hover:underline">Chat form</Link>}
      />
      <StatStrip
        items={[
          { label: "Leads, 30 days", value: figure(summary.isLoading, summary.isError, summary.data?.leads ?? 0) },
          { label: "With a phone", value: figure(summary.isLoading, summary.isError, summary.data?.with_phone ?? 0) },
          { label: "Call requests", value: figure(summary.isLoading, summary.isError, summary.data?.call_requests ?? 0) },
          { label: "With an email", value: figure(leads.isLoading, leads.isError, withEmail.length) },
        ]}
      />
      <section className="rounded-2xl border border-border bg-card">
        {leads.isLoading ? (
          <p className="px-4 py-8 text-[13px] text-muted-foreground">Loading form leads…</p>
        ) : leads.isError ? (
          <p className="px-4 py-8 text-[13px] text-muted-foreground">Form leads could not be loaded.</p>
        ) : withEmail.length === 0 ? (
          <EmptyNotice title="No email addresses from forms yet" hint="When a visitor leaves an email in your chat or form, it shows up here." />
        ) : (
          <ul>
            {withEmail.map((lead) => (
              <li key={lead.id} className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0">
                <span className="truncate text-[13.5px] font-medium text-foreground">{lead.name || "Website visitor"}</span>
                <span className="truncate text-[12.5px] text-stone-500">{lead.email}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
