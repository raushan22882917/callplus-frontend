"use client"

import { AppointmentCalendar } from "@/components/operations/appointment-calendar"
import { PageHeader } from "@/components/operations/shared"
import { ServicesResources } from "@/components/operations/services-resources"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuthStore } from "@/lib/stores/auth-store"

export default function AppointmentsPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const canManage = hasPermission("customers.manage")
  return (
    <div className="space-y-6">
      <PageHeader
        active="appointments"
        title="Appointments"
        description="Book, move and cancel appointments against real staff, chair and room availability."
      />
      <Tabs defaultValue="calendar" className="space-y-4">
        <TabsList>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
          <TabsTrigger value="setup">Services &amp; resources</TabsTrigger>
        </TabsList>
        <TabsContent value="calendar">
          <AppointmentCalendar canManage={canManage} />
        </TabsContent>
        <TabsContent value="setup">
          <ServicesResources canManage={canManage} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
