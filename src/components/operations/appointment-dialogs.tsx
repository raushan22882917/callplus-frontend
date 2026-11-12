"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { StatusBadge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  apiBookAppointment,
  apiCancelAppointment,
  apiGetAvailability,
  apiGetResources,
  apiGetServices,
  apiRescheduleAppointment,
  apiSetAppointmentStatus,
  type Appointment,
  type Slot,
} from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { CustomerSelect, Field, LoadingState, NativeSelect, errorText, toDateInputValue } from "./shared"

function SlotPicker({
  date,
  serviceId,
  resourceId,
  value,
  onChange,
}: {
  date: string
  serviceId: string
  resourceId: string
  value: Slot | null
  onChange: (s: Slot) => void
}) {
  const enabled = !!date && !!serviceId
  const slots = useQuery({
    queryKey: ["availability", date, serviceId, resourceId],
    queryFn: () => apiGetAvailability(date, serviceId, resourceId || undefined),
    enabled,
  })
  if (!enabled) return <p className="text-xs text-stone-400">Choose a service and date to see free times.</p>
  if (slots.isLoading) return <LoadingState label="Finding free slots..." />
  if (slots.isError) return <p className="text-xs text-red-500">{errorText(slots.error)}</p>
  if ((slots.data ?? []).length === 0)
    return <p className="text-xs text-stone-500">No free slots on this day.</p>
  return (
    <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
      {(slots.data ?? []).map((s) => {
        const selected = value?.start === s.start && value?.resource_id === s.resource_id
        return (
          <button
            type="button"
            key={`${s.resource_id}-${s.start}`}
            onClick={() => onChange(s)}
            className={`rounded-md border px-2.5 py-1 text-xs ${
              selected
                ? "border-emerald-600 bg-emerald-50 text-emerald-700 "
                : "border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            {new Date(s.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            <span className="ml-1 text-stone-400">{s.resource_name}</span>
          </button>
        )
      })}
    </div>
  )
}

export function BookDialog({
  open,
  onOpenChange,
  initialDate,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialDate: Date
}) {
  const qc = useQueryClient()
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const services = useQuery({ queryKey: ["op-services", tenantId], queryFn: apiGetServices, enabled: open && !!tenantId })
  const resources = useQuery({ queryKey: ["op-resources", tenantId], queryFn: apiGetResources, enabled: open && !!tenantId })
  const [customerId, setCustomerId] = useState("")
  const [serviceId, setServiceId] = useState("")
  const [resourceId, setResourceId] = useState("")
  const [date, setDate] = useState(toDateInputValue(initialDate))
  const [slot, setSlot] = useState<Slot | null>(null)
  const [notes, setNotes] = useState("")

  const book = useMutation({
    mutationFn: apiBookAppointment,
    onSuccess: (a) => {
      toast.success("Appointment booked", { description: `Confirmation #${a.id.slice(0, 8)}` })
      qc.invalidateQueries({ queryKey: ["appointments"] })
      qc.invalidateQueries({ queryKey: ["availability"] })
      onOpenChange(false)
      setNotes("")
      setSlot(null)
    },
    onError: (e) => toast.error(errorText(e, "Could not book")),
  })

  const activeServices = (services.data ?? []).filter((s) => s.is_active)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!customerId || !serviceId || !slot) {
              toast.error("Choose a customer, service and time slot")
              return
            }
            book.mutate({
              customer_id: customerId,
              service_id: serviceId,
              start_at: slot.start,
              resource_id: slot.resource_id,
              notes: notes.trim() || undefined,
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>New appointment</DialogTitle>
            <DialogDescription className="text-xs">Only free slots within working hours are offered.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Field label="Customer">
              <CustomerSelect value={customerId} onChange={setCustomerId} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Service">
                <NativeSelect
                  value={serviceId}
                  onChange={(e) => {
                    setServiceId(e.target.value)
                    setSlot(null)
                  }}
                >
                  <option value="">Select service</option>
                  {activeServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.duration_minutes}m)
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Resource (optional)">
                <NativeSelect
                  value={resourceId}
                  onChange={(e) => {
                    setResourceId(e.target.value)
                    setSlot(null)
                  }}
                >
                  <option value="">Any available</option>
                  {(resources.data ?? [])
                    .filter((r) => r.is_active)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                </NativeSelect>
              </Field>
            </div>
            <Field label="Date">
              <Input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setSlot(null)
                }}
              />
            </Field>
            <Field label="Time">
              <SlotPicker date={date} serviceId={serviceId} resourceId={resourceId} value={slot} onChange={setSlot} />
            </Field>
            <Field label="Notes">
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={book.isPending}>
              {book.isPending ? "Booking..." : "Book appointment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AppointmentDialog({
  appointment,
  onClose,
}: {
  appointment: Appointment | null
  onClose: () => void
}) {
  // Keyed so local state resets for each appointment without an effect.
  return appointment ? <AppointmentDialogInner key={appointment.id} appointment={appointment} onClose={onClose} /> : null
}

function AppointmentDialogInner({
  appointment,
  onClose,
}: {
  appointment: Appointment
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [mode, setMode] = useState<"view" | "reschedule" | "cancel">("view")
  const [date, setDate] = useState(() => toDateInputValue(new Date(appointment.start_at)))
  const [slot, setSlot] = useState<Slot | null>(null)
  const [reason, setReason] = useState("")

  const done = (message: string) => {
    toast.success(message)
    qc.invalidateQueries({ queryKey: ["appointments"] })
    qc.invalidateQueries({ queryKey: ["availability"] })
    onClose()
  }
  const reschedule = useMutation({
    mutationFn: (v: { id: string; slot: Slot }) =>
      apiRescheduleAppointment(v.id, { start_at: v.slot.start, resource_id: v.slot.resource_id }),
    onSuccess: () => done("Appointment rescheduled"),
    onError: (e) => toast.error(errorText(e, "Could not reschedule")),
  })
  const cancel = useMutation({
    mutationFn: (v: { id: string; reason: string }) => apiCancelAppointment(v.id, v.reason || undefined),
    onSuccess: () => done("Appointment cancelled"),
    onError: (e) => toast.error(errorText(e, "Could not cancel")),
  })
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: "confirmed" | "completed" | "no_show" }) =>
      apiSetAppointmentStatus(v.id, v.status),
    onSuccess: () => done("Status updated"),
    onError: (e) => toast.error(errorText(e)),
  })

  const a = appointment
  const active = a.status === "booked" || a.status === "confirmed"
  const started = new Date(a.start_at) <= new Date()

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{a.service_name ?? "Appointment"}</DialogTitle>
          <DialogDescription className="text-xs">
            {a.customer_name ?? "Customer"} · with {a.resource_name ?? "resource"} · #{a.id.slice(0, 8)}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <StatusBadge status={a.status} />
            <span>
              {new Date(a.start_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} -{" "}
              {new Date(a.end_at).toLocaleTimeString([], { timeStyle: "short" })}
            </span>
          </div>
          {a.notes && <p>Notes: {a.notes}</p>}
          {a.cancel_reason && <p>Cancel reason: {a.cancel_reason}</p>}
          {a.reminder_sent_at && <p>Reminder sent {new Date(a.reminder_sent_at).toLocaleString()}</p>}
          {a.reminder_error && <p className="text-amber-600">Reminder issue: {a.reminder_error}</p>}

          {mode === "reschedule" && (
            <div className="space-y-3 border-t border-stone-200 pt-3">
              <Field label="New date">
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value)
                    setSlot(null)
                  }}
                />
              </Field>
              <Field label="New time">
                <SlotPicker date={date} serviceId={a.service_id} resourceId="" value={slot} onChange={setSlot} />
              </Field>
            </div>
          )}
          {mode === "cancel" && (
            <Field label="Reason (optional)">
              <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
        </div>
        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          {mode === "view" && active ? (
            <>
              <div className="flex flex-wrap gap-2">
                {a.status === "booked" && (
                  <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "confirmed" })}>
                    Confirm
                  </Button>
                )}
                {started && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "completed" })}>
                      Completed
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: a.id, status: "no_show" })}>
                      No-show
                    </Button>
                  </>
                )}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setMode("reschedule")}>
                  Reschedule
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setMode("cancel")}>
                  Cancel appointment
                </Button>
              </div>
            </>
          ) : mode === "reschedule" ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setMode("view")}>
                Back
              </Button>
              <Button
                size="sm"
                disabled={!slot || reschedule.isPending}
                onClick={() => slot && reschedule.mutate({ id: a.id, slot })}
              >
                {reschedule.isPending ? "Saving..." : "Confirm new time"}
              </Button>
            </>
          ) : mode === "cancel" ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => setMode("view")}>
                Back
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate({ id: a.id, reason })}
              >
                {cancel.isPending ? "Cancelling..." : "Confirm cancellation"}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
