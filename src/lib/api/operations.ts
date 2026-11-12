import { apiClient } from "./client"

// ---------- types ----------

export type Priority = "low" | "medium" | "high" | "urgent"
export type SLAState = "ok" | "at_risk" | "breached" | "met"

export interface TicketCategory {
  id: string
  name: string
  department: string
  description: string | null
  is_active: boolean
}

export interface SLAPolicy {
  id: string
  priority: Priority
  first_response_minutes: number
  resolution_minutes: number
  business_hours_only: boolean
  business_start_hour: number
  business_end_hour: number
  timezone: string
  is_active: boolean
}

export type SLAPolicyInput = Omit<SLAPolicy, "id">

export interface SLAClock {
  due_at: string
  state: SLAState
  seconds_remaining: number | null
}

export interface TicketSLA {
  ticket_id: string
  subject: string
  ticket_status: string
  priority: Priority
  department: string | null
  category_id: string | null
  started_at: string
  first_response: SLAClock
  resolution: SLAClock
  breached: boolean
}

export interface SLASummaryRow {
  department: string
  priority: Priority
  total: number
  open: number
  breached: number
  at_risk: number
  met: number
  compliance_pct: number | null
}

export interface BookableService {
  id: string
  name: string
  description: string | null
  duration_minutes: number
  price: string
  is_active: boolean
}

export type WorkingHours = Record<string, string[][]>

export interface AppointmentResource {
  id: string
  name: string
  kind: "staff" | "chair" | "room"
  working_hours: WorkingHours
  timezone: string
  is_active: boolean
}

export interface Slot {
  resource_id: string
  resource_name: string
  start: string
  end: string
}

export type AppointmentStatus = "booked" | "confirmed" | "cancelled" | "completed" | "no_show"

export interface Appointment {
  id: string
  customer_id: string
  service_id: string
  resource_id: string
  start_at: string
  end_at: string
  status: AppointmentStatus
  source: string
  notes: string | null
  cancel_reason: string | null
  reminder_sent_at: string | null
  reminder_error: string | null
  customer_name: string | null
  service_name: string | null
  resource_name: string | null
}

export type FollowUpChannel = "call" | "whatsapp" | "sms" | "email" | "auto"
export type FollowUpStatus = "pending" | "done" | "failed" | "cancelled"

export interface FollowUp {
  id: string
  customer_id: string
  channel: FollowUpChannel
  due_at: string
  status: FollowUpStatus
  payload: {
    message?: string
    subject?: string
    template_name?: string
    /** channel "auto": what the AI should achieve. It picks the channel and writes the message. */
    goal?: string
    purpose?: "marketing" | "service"
    fallback_after_minutes?: number
    auto?: { tried: { channel: string; ok: boolean; error?: string; at: string }[]; sent_at: string | null; result?: string }
  }
  created_by: "ai" | "human" | "workflow"
  reference_type: string | null
  reference_id: string | null
  attempts: number
  last_error: string | null
  executed_at: string | null
  created_at: string
  customer_name: string | null
}

export type PromiseStatus = "pending" | "kept" | "broken" | "cancelled"

export interface PaymentPromise {
  id: string
  customer_id: string
  amount: string
  currency: string
  due_date: string
  promised_on: string
  status: PromiseStatus
  notes: string | null
  created_by: string
  customer_name: string | null
  overdue: boolean
  days_overdue: number
}

// ---------- SLA ----------

export const apiGetSlaPolicies = async () =>
  (await apiClient.get<SLAPolicy[]>("/operations/sla/policies")).data
export const apiCreateSlaPolicy = async (body: SLAPolicyInput) =>
  (await apiClient.post<SLAPolicy>("/operations/sla/policies", body)).data
export const apiUpdateSlaPolicy = async (id: string, body: Partial<SLAPolicyInput>) =>
  (await apiClient.patch<SLAPolicy>(`/operations/sla/policies/${id}`, body)).data
export const apiDeleteSlaPolicy = async (id: string) => {
  await apiClient.delete(`/operations/sla/policies/${id}`)
}
export const apiGetTicketSla = async (params: { breached?: boolean; open_only?: boolean } = {}) =>
  (await apiClient.get<TicketSLA[]>("/operations/sla/tickets", { params })).data
export const apiGetSlaSummary = async () =>
  (await apiClient.get<SLASummaryRow[]>("/operations/sla/summary")).data
export const apiSetTicketCategory = async (ticketId: string, categoryId: string | null) =>
  (await apiClient.patch<TicketSLA>(`/operations/sla/tickets/${ticketId}`, { category_id: categoryId })).data

export const apiGetCategories = async () =>
  (await apiClient.get<TicketCategory[]>("/operations/categories")).data
export const apiCreateCategory = async (body: { name: string; department: string; description?: string }) =>
  (await apiClient.post<TicketCategory>("/operations/categories", body)).data
export const apiUpdateCategory = async (id: string, body: Partial<TicketCategory>) =>
  (await apiClient.patch<TicketCategory>(`/operations/categories/${id}`, body)).data
export const apiDeleteCategory = async (id: string) => {
  await apiClient.delete(`/operations/categories/${id}`)
}

// ---------- appointments ----------

export const apiGetServices = async () =>
  (await apiClient.get<BookableService[]>("/operations/services")).data
export const apiCreateService = async (body: {
  name: string
  description?: string
  duration_minutes: number
  price: string
}) => (await apiClient.post<BookableService>("/operations/services", body)).data
export const apiUpdateService = async (id: string, body: Partial<BookableService>) =>
  (await apiClient.patch<BookableService>(`/operations/services/${id}`, body)).data
export const apiDeleteService = async (id: string) => {
  await apiClient.delete(`/operations/services/${id}`)
}

export const apiGetResources = async () =>
  (await apiClient.get<AppointmentResource[]>("/operations/resources")).data
export const apiCreateResource = async (body: {
  name: string
  kind: string
  working_hours: WorkingHours
  timezone: string
}) => (await apiClient.post<AppointmentResource>("/operations/resources", body)).data
export const apiUpdateResource = async (id: string, body: Partial<AppointmentResource>) =>
  (await apiClient.patch<AppointmentResource>(`/operations/resources/${id}`, body)).data
export const apiDeleteResource = async (id: string) => {
  await apiClient.delete(`/operations/resources/${id}`)
}

export const apiGetAvailability = async (date: string, serviceId: string, resourceId?: string) =>
  (
    await apiClient.get<Slot[]>("/operations/availability", {
      params: { date, service_id: serviceId, resource_id: resourceId || undefined },
    })
  ).data

export const apiGetAppointments = async (from: string, to: string) =>
  (await apiClient.get<Appointment[]>("/operations/appointments", { params: { from, to } })).data

export interface CalendarCallback {
  id: string
  kind: "ticket" | "follow_up"
  start_at: string
  end_at: string
  title: string
  detail: string
  customer_name: string | null
  ticket_id: string | null
}

export interface CalendarCallbacks {
  events: CalendarCallback[]
  nearest_at: string | null
}

/** Callback tickets and scheduled call-backs whose time falls in the window. */
export const apiGetCalendarCallbacks = async (from: string, to: string) =>
  (await apiClient.get<CalendarCallbacks>("/operations/calendar-callbacks", { params: { from, to } })).data
export const apiBookAppointment = async (body: {
  customer_id: string
  service_id: string
  start_at: string
  resource_id?: string
  notes?: string
}) => (await apiClient.post<Appointment>("/operations/appointments", body)).data
export const apiRescheduleAppointment = async (id: string, body: { start_at: string; resource_id?: string }) =>
  (await apiClient.post<Appointment>(`/operations/appointments/${id}/reschedule`, body)).data
export const apiCancelAppointment = async (id: string, reason?: string) =>
  (await apiClient.post<Appointment>(`/operations/appointments/${id}/cancel`, { reason })).data
export const apiSetAppointmentStatus = async (id: string, status: "confirmed" | "completed" | "no_show") =>
  (await apiClient.post<Appointment>(`/operations/appointments/${id}/status`, { status })).data

// ---------- follow-ups ----------

export const apiGetFollowUps = async (params: { status?: string; channel?: string } = {}) =>
  (await apiClient.get<FollowUp[]>("/operations/follow-ups", { params })).data
export const apiCreateFollowUp = async (body: {
  customer_id: string
  channel: FollowUpChannel
  due_at: string
  message?: string
  subject?: string
  goal?: string
  purpose?: "marketing" | "service"
  fallback_after_minutes?: number
}) => (await apiClient.post<FollowUp>("/operations/follow-ups", body)).data
const CHANNEL_NAME: Record<string, string> = { whatsapp: "WhatsApp", sms: "SMS", email: "email" }

/** One line on how an AI follow-up is going: where it was sent, what failed, why it stopped. */
export function autoProgress(f: Pick<FollowUp, "channel" | "payload" | "status">): string | null {
  if (f.channel !== "auto") return null
  const tried = f.payload.auto?.tried ?? []
  const sent = tried.filter((t) => t.ok).map((t) => CHANNEL_NAME[t.channel] ?? t.channel)
  const failed = tried.filter((t) => !t.ok).map((t) => CHANNEL_NAME[t.channel] ?? t.channel)
  const parts: string[] = []
  if (sent.length) parts.push(`Sent on ${sent.join(", then ")}`)
  if (failed.length) parts.push(`${failed.join(", ")} did not work`)
  if (f.payload.auto?.result) parts.push(f.payload.auto.result)
  else if (!sent.length && f.status === "pending") parts.push("Waiting to be sent")
  return parts.length ? parts.join(". ") : null
}

export const apiUpdateFollowUp = async (
  id: string,
  body: { due_at?: string; status?: "pending" | "cancelled"; message?: string }
) => (await apiClient.patch<FollowUp>(`/operations/follow-ups/${id}`, body)).data
export const apiRunFollowUp = async (id: string) =>
  (await apiClient.post<FollowUp>(`/operations/follow-ups/${id}/run`)).data

// ---------- collections ----------

export const apiGetPromises = async (status?: string) =>
  (await apiClient.get<PaymentPromise[]>("/operations/collections/promises", { params: { status } })).data
export const apiGetOverduePromises = async () =>
  (await apiClient.get<PaymentPromise[]>("/operations/collections/overdue")).data
export const apiCreatePromise = async (body: {
  customer_id: string
  amount: string
  currency: string
  due_date: string
  notes?: string
}) => (await apiClient.post<PaymentPromise>("/operations/collections/promises", body)).data
export const apiUpdatePromise = async (
  id: string,
  body: { status?: PromiseStatus; due_date?: string; notes?: string }
) => (await apiClient.patch<PaymentPromise>(`/operations/collections/promises/${id}`, body)).data
export const apiRemindPromise = async (id: string, channel: FollowUpChannel = "whatsapp") =>
  (await apiClient.post<FollowUp>(`/operations/collections/promises/${id}/remind`, null, { params: { channel } })).data
