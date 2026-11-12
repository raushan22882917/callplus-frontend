"use client"

import * as React from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/app/page-header"
import { CalendarMark, MonthBoard, dayKey } from "@/components/marketing/studio"
import { apiGetAppointments } from "@/lib/api/operations"
import { apiGetWhatsAppOverview } from "@/lib/api/whatsapp-studio"
import { formatDate } from "@/lib/utils"

export default function WhatsAppCalendarPage() {
  const [cursor, setCursor] = React.useState(() => new Date())
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const from = new Date(year, month, 1).toISOString()
  const to = new Date(year, month + 1, 1).toISOString()
  const overview = useQuery({ queryKey: ["whatsapp-overview"], queryFn: apiGetWhatsAppOverview })
  const appointments = useQuery({
    queryKey: ["whatsapp-appointments", year, month],
    queryFn: () => apiGetAppointments(from, to),
    retry: false,
  })
  const marks: CalendarMark[] = []
  for (const appointment of appointments.data ?? []) {
    if (appointment.status === "cancelled") continue
    marks.push({
      id: appointment.id,
      day: dayKey(new Date(appointment.start_at)),
      label: appointment.customer_name || appointment.service_name || "Appointment",
      href: "/operations/appointments",
    })
  }
  for (const campaign of overview.data?.campaigns ?? []) {
    if (!campaign.scheduled_at) continue
    marks.push({
      id: campaign.id,
      day: dayKey(new Date(campaign.scheduled_at)),
      label: `Broadcast: ${campaign.name}`,
      href: `/campaigns/${campaign.id}`,
    })
  }
  const booked = (appointments.data ?? []).filter((item) => item.status !== "cancelled")

  return (
    <div>
      <PageHeader
        title="Appointments"
        description="Booked appointments and scheduled WhatsApp broadcasts. On a phone, only days with something on them are listed."
        actions={<Link href="/operations/appointments" className="text-[13px] font-medium text-primary hover:underline">Manage appointments</Link>}
      />
      <MonthBoard cursor={cursor} onChange={setCursor} marks={marks} empty="Nothing booked or scheduled this month." />
      <section className="mt-4 rounded-2xl border border-border bg-card">
        <h2 className="px-4 py-3 text-[14px] font-medium text-foreground">Appointments this month</h2>
        {appointments.isLoading ? (
          <p className="px-4 pb-4 text-[13px] text-muted-foreground">Loading appointments…</p>
        ) : appointments.isError ? (
          <p className="px-4 pb-4 text-[13px] text-muted-foreground">Appointments could not be loaded. Broadcasts are still on the calendar.</p>
        ) : booked.length === 0 ? (
          <p className="px-4 pb-4 text-[13px] text-muted-foreground">Nothing booked this month.</p>
        ) : (
          <ul>
            {booked.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-[13px]">
                <span className="min-w-0 truncate text-foreground">{item.customer_name || "Appointment"} · {item.service_name || item.status}</span>
                <span className="shrink-0 text-muted-foreground">{formatDate(item.start_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
