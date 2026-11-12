"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Users } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { PersonList, figure } from "@/components/marketing/studio"
import { apiGetEmailContacts, apiGetEmailOverview } from "@/lib/api/email-studio"

export default function EmailAudiencePage() {
  const overview = useQuery({ queryKey: ["email-overview"], queryFn: apiGetEmailOverview })
  const contacts = useQuery({ queryKey: ["email-contacts"], queryFn: apiGetEmailContacts })
  const withEmail = overview.data?.customers_with_email ?? 0
  const total = overview.data?.customers_total ?? 0
  const people = (contacts.data ?? []).map((customer) => ({
    id: customer.id,
    href: `/customers/${customer.id}`,
    name: customer.name || "Unnamed",
    detail: customer.email || "",
  }))

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="Customers who have an email address. Campaigns send to this list. The latest 200 are shown."
        actions={<Link href="/customers" className="text-[13px] font-medium text-primary hover:underline">All customers</Link>}
      />
      <StatStrip
        items={[
          { label: "With an email", value: figure(overview.isLoading, overview.isError, withEmail), icon: Users },
          { label: "No email", value: figure(overview.isLoading, overview.isError, Math.max(0, total - withEmail)) },
          { label: "All customers", value: figure(overview.isLoading, overview.isError, total) },
          { label: "In this list", value: figure(contacts.isLoading, contacts.isError, contacts.data?.length ?? 0) },
        ]}
      />
      <PersonList
        people={people}
        loading={contacts.isLoading}
        failed={contacts.isError}
        emptyTitle="No email addresses yet"
        emptyDescription="Add an email on a customer, then a campaign can send to them."
      />
    </div>
  )
}
