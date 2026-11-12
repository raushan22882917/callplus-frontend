"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Users } from "lucide-react"
import { PageHeader } from "@/components/app/page-header"
import { StatStrip } from "@/components/app/stat-strip"
import { PersonList, figure } from "@/components/marketing/studio"
import { apiGetWhatsAppContacts, apiGetWhatsAppOverview } from "@/lib/api/whatsapp-studio"

export default function WhatsAppContactsPage() {
  const overview = useQuery({ queryKey: ["whatsapp-overview"], queryFn: apiGetWhatsAppOverview })
  const contacts = useQuery({ queryKey: ["whatsapp-contacts"], queryFn: apiGetWhatsAppContacts })
  const people = (contacts.data ?? []).map((customer) => ({
    id: customer.id,
    href: `/customers/${customer.id}`,
    name: customer.name || "Unnamed",
    detail: customer.phone || "",
  }))

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="Customers with a phone number. The list shows the latest 200."
        actions={<Link href="/crm" className="text-[13px] font-medium text-primary hover:underline">Open CRM</Link>}
      />
      <StatStrip
        items={[
          { label: "With a phone", value: figure(overview.isLoading, overview.isError, overview.data?.customers_with_phone ?? 0), icon: Users },
          { label: "New leads", value: figure(overview.isLoading, overview.isError, overview.data?.new_leads ?? 0) },
          { label: "Qualified", value: figure(overview.isLoading, overview.isError, overview.data?.qualified_leads ?? 0) },
          { label: "In this list", value: figure(contacts.isLoading, contacts.isError, contacts.data?.length ?? 0) },
        ]}
      />
      <PersonList
        people={people}
        loading={contacts.isLoading}
        failed={contacts.isError}
        emptyTitle="No phone numbers yet"
        emptyDescription="Add a phone number on a customer, then they show up here for broadcasts and chats."
      />
    </div>
  )
}
