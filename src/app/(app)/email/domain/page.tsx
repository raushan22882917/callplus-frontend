"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { apiGetMailbox } from "@/lib/api/mailbox"

import { EmptyNotice } from "@/components/app/empty-state"
export default function EmailDomainPage() {
  const mailbox = useQuery({ queryKey: ["email-mailbox"], queryFn: apiGetMailbox })
  const from = mailbox.data?.from_email || ""
  const domain = from.includes("@") ? from.split("@")[1] : ""

  return (
    <div>
      <PageHeader
        title="Sending domain"
        description="The address campaigns send from. It comes from the mailbox you connect."
        actions={<Link href="/email" className="text-[13px] font-medium text-primary hover:underline">Change mailbox</Link>}
      />
      <section className="rounded-2xl border border-border bg-card px-4 py-4">
        {mailbox.isLoading ? (
          <p className="text-[13px] text-muted-foreground">Loading the mailbox…</p>
        ) : mailbox.isError ? (
          <p className="text-[13px] text-muted-foreground">The sending address could not be loaded.</p>
        ) : !from ? (
          <EmptyNotice title="No sending address yet" hint="Connect Gmail, Microsoft, or your own mail server and campaigns will send from it." action={<Link href="/email" className="text-[13px] font-medium text-primary hover:underline">Connect a mailbox</Link>} />
        ) : (
          <dl className="grid gap-4 sm:grid-cols-2 text-[13.5px]">
            <div>
              <dt className="text-[12.5px] text-muted-foreground">From</dt>
              <dd className="mt-1 font-medium text-foreground">{mailbox.data?.from_name ? `${mailbox.data.from_name} <${from}>` : from}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-muted-foreground">Domain</dt>
              <dd className="mt-1 font-medium text-foreground">{domain}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-muted-foreground">How it sends</dt>
              <dd className="mt-1 font-medium capitalize text-foreground">{mailbox.data?.mode || "Not connected"}</dd>
            </div>
            {mailbox.data?.smtp_host && (
              <div>
                <dt className="text-[12.5px] text-muted-foreground">Mail server</dt>
                <dd className="mt-1 font-medium text-foreground">{mailbox.data.smtp_host}:{mailbox.data.smtp_port}</dd>
              </div>
            )}
          </dl>
        )}
      </section>
    </div>
  )
}
