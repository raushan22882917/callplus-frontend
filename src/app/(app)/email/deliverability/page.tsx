"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { figure } from "@/components/marketing/studio"
import { apiGetEmailOverview } from "@/lib/api/email-studio"
import { apiGetMailbox } from "@/lib/api/mailbox"

export default function EmailDeliverabilityPage() {
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const mailbox = useQuery({ queryKey: ["email-mailbox"], queryFn: apiGetMailbox })
  const sent = (overview.data?.contacts_by_status.sent ?? 0) + (overview.data?.contacts_by_status.completed ?? 0)
  const failed = overview.data?.contacts_by_status.failed ?? 0
  const tried = sent + failed
  const failedShare = tried === 0 ? "—" : `${Math.round((failed / tried) * 100)}%`

  return (
    <div>
      <PageHeader
        title="Deliverability"
        description="Sends that went out, and sends the mail server refused."
        actions={<Link href="/email" className="text-[13px] font-medium text-primary hover:underline">Mailbox</Link>}
      />
      <StatStrip
        items={[
          { label: "Sent", value: figure(overview.isLoading, overview.isError, sent) },
          { label: "Failed", value: figure(overview.isLoading, overview.isError, failed) },
          { label: "Failed share", value: figure(overview.isLoading, overview.isError, failedShare) },
          { label: "Mailbox", value: figure(mailbox.isLoading, mailbox.isError, mailbox.data?.status || "Not connected") },
        ]}
      />
      <section className="rounded-2xl border border-border bg-card px-4 py-4 text-[13.5px] leading-relaxed text-foreground">
        {mailbox.isError ? (
          <p className="text-muted-foreground">The mailbox status could not be loaded.</p>
        ) : mailbox.data?.last_error ? (
          <p><span className="text-muted-foreground">Last mailbox error. </span>{mailbox.data.last_error}</p>
        ) : mailbox.data?.from_email ? (
          <p>Sending as {mailbox.data.from_email}. Sent means the mail server accepted the message. Failed means it refused it.</p>
        ) : (
          <p className="text-muted-foreground">Connect a mailbox before a campaign can send.</p>
        )}
      </section>
    </div>
  )
}
