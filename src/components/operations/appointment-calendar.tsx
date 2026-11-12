"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { apiGetAppointments, apiGetCalendarCallbacks, apiGetResources, type Appointment, type CalendarCallback } from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import { AppointmentDialog, BookDialog } from "./appointment-dialogs"
import { CARD, ErrorState, LoadingState, NativeSelect, errorText } from "./shared"

const HOUR_PX = 52
// The whole day, 00:00 to 24:00: appointments at night or very early are never hidden.
const START_HOUR = 0
const END_HOUR = 24
// Where the view starts when it opens, so the working day is in sight without scrolling.
const OPEN_AT_HOUR = 7

const STATUS_COLOR: Record<string, string> = {
  booked: "bg-blue-100 border-blue-300 text-blue-900 ",
  confirmed: "bg-emerald-100 border-emerald-300 text-emerald-900 ",
  completed: "bg-stone-100 border-stone-300 text-stone-700 ",
  no_show: "bg-amber-100 border-amber-300 text-amber-900 ",
  cancelled: "bg-red-50 border-red-200 text-red-400 line-through ",
}

function CallbackBlock({ item, dayStart, onOpen }: { item: CalendarCallback; dayStart: number; onOpen: () => void }) {
  const s = new Date(item.start_at)
  const e = new Date(item.end_at)
  const startMin = Math.max((s.getTime() - dayStart) / 60000, START_HOUR * 60)
  const endMin = Math.min((e.getTime() - dayStart) / 60000, END_HOUR * 60)
  if (endMin <= startMin) return null
  return (
    <button
      type="button"
      onClick={onOpen}
      className="absolute left-1 right-1 overflow-hidden rounded-md border border-amber-300 bg-amber-100 px-1.5 py-1 text-left text-[11px] leading-tight text-amber-900 hover:brightness-95"
      style={{
        top: ((startMin - START_HOUR * 60) / 60) * HOUR_PX,
        height: Math.max(((endMin - startMin) / 60) * HOUR_PX - 2, 18),
      }}
    >
      <span className="block truncate font-semibold">{item.title}</span>
      <span className="block truncate opacity-80">{item.detail}</span>
    </button>
  )
}

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}
function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
function startOfWeek(d: Date) {
  const x = startOfDay(d)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

export function AppointmentCalendar({ canManage }: { canManage: boolean }) {
  const router = useRouter()
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const [mode, setMode] = useState<"day" | "week">("week")
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()))
  const [resourceFilter, setResourceFilter] = useState("")
  const [showCancelled, setShowCancelled] = useState(false)
  const [selected, setSelected] = useState<Appointment | null>(null)
  const [bookOpen, setBookOpen] = useState(false)

  const rangeStart = mode === "week" ? startOfWeek(anchor) : anchor
  const days = useMemo(
    () => Array.from({ length: mode === "week" ? 7 : 1 }, (_, i) => addDays(rangeStart, i)),
    [mode, rangeStart]
  )
  const rangeEnd = addDays(rangeStart, days.length)

  const resources = useQuery({
    queryKey: ["op-resources", tenantId],
    queryFn: apiGetResources,
    enabled: !!tenantId,
  })
  const appointments = useQuery({
    queryKey: ["appointments", tenantId, rangeStart.toISOString(), rangeEnd.toISOString()],
    queryFn: () => apiGetAppointments(rangeStart.toISOString(), rangeEnd.toISOString()),
    enabled: !!tenantId,
  })
  const callbacks = useQuery({
    queryKey: ["calendar-callbacks", tenantId, rangeStart.toISOString(), rangeEnd.toISOString()],
    queryFn: () => apiGetCalendarCallbacks(rangeStart.toISOString(), rangeEnd.toISOString()),
    enabled: !!tenantId,
  })

  const visible = (appointments.data ?? []).filter(
    (a) => (!resourceFilter || a.resource_id === resourceFilter) && (showCancelled || a.status !== "cancelled")
  )
  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i)
  const bodyRef = useRef<HTMLDivElement>(null)
  const loaded = !appointments.isLoading && !appointments.isError && !callbacks.isLoading
  useEffect(() => {
    if (!loaded || !bodyRef.current) return
    // Open on 07:00, or an hour before the earliest appointment if that is earlier.
    let from = OPEN_AT_HOUR
    for (const a of [...visible, ...(callbacks.data?.events ?? [])]) {
      const start = new Date(a.start_at)
      from = Math.min(from, Math.max(start.getHours() - 1, 0))
    }
    bodyRef.current.scrollTop = from * HOUR_PX
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, mode, anchor.getTime()])
  const step = mode === "week" ? 7 : 1
  const today = startOfDay(new Date()).getTime()

  const label =
    mode === "day"
      ? anchor.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })
      : `${days[0].toLocaleDateString([], { month: "short", day: "numeric" })} - ${days[6].toLocaleDateString([], {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}`

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous" onClick={() => setAnchor(addDays(anchor, -step))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAnchor(startOfDay(new Date()))}>
            Today
          </Button>
          <Button variant="outline" size="icon" aria-label="Next" onClick={() => setAnchor(addDays(anchor, step))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-stone-900 ml-2">{label}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect className="w-40" value={resourceFilter} onChange={(e) => setResourceFilter(e.target.value)}>
            <option value="">All resources</option>
            {(resources.data ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
          <label className="flex items-center gap-1.5 text-xs text-stone-500">
            <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
            Cancelled
          </label>
          <div className="flex gap-1 rounded-lg bg-stone-100 p-1">
            {(["day", "week"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium capitalize",
                  mode === m ? "bg-card text-stone-900" : "text-stone-500"
                )}
              >
                {m}
              </button>
            ))}
          </div>
          {canManage && (
            <Button size="sm" onClick={() => setBookOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New appointment
            </Button>
          )}
        </div>
      </div>

      <div className={`${CARD} overflow-hidden`}>
        {appointments.isLoading || callbacks.isLoading ? (
          <LoadingState label="Loading appointments..." />
        ) : appointments.isError ? (
          <ErrorState message={errorText(appointments.error)} onRetry={() => appointments.refetch()} />
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid border-b border-border" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
                <div />
                {days.map((d) => (
                  <div
                    key={d.toISOString()}
                    className={cn(
                      "px-2 py-2 text-center text-xs font-medium border-l border-border",
                      d.getTime() === today ? "text-emerald-700" : "text-stone-600"
                    )}
                  >
                    {d.toLocaleDateString([], { weekday: "short", day: "numeric" })}
                  </div>
                ))}
              </div>
              <div ref={bodyRef} className="max-h-[68vh] overflow-y-auto">
              <div className="grid" style={{ gridTemplateColumns: `56px repeat(${days.length}, 1fr)` }}>
                <div>
                  {hours.map((h) => (
                    <div key={h} className="text-[10px] text-stone-400 pr-2 text-right" style={{ height: HOUR_PX }}>
                      {String(h).padStart(2, "0")}:00
                    </div>
                  ))}
                </div>
                {days.map((d) => {
                  const dayStart = d.getTime()
                  const dayEnd = addDays(d, 1).getTime()
                  const items = visible.filter(
                    (a) => new Date(a.start_at).getTime() < dayEnd && new Date(a.end_at).getTime() > dayStart
                  )
                  const calls = (callbacks.data?.events ?? []).filter(
                    (c) => new Date(c.start_at).getTime() < dayEnd && new Date(c.end_at).getTime() > dayStart
                  )
                  return (
                    <div
                      key={d.toISOString()}
                      className="relative border-l border-border"
                      style={{ height: hours.length * HOUR_PX }}
                    >
                      {hours.map((h) => (
                        <div
                          key={h}
                          className="border-b border-stone-100"
                          style={{ height: HOUR_PX }}
                        />
                      ))}
                      {calls.map((c) => (
                        <CallbackBlock key={c.id} item={c} dayStart={dayStart} onOpen={() => router.push(c.ticket_id ? `/tickets/${c.ticket_id}` : "/operations/follow-ups")} />
                      ))}
                      {items.map((a) => {
                        const s = new Date(a.start_at)
                        const e = new Date(a.end_at)
                        const startMin = Math.max((s.getTime() - dayStart) / 60000, START_HOUR * 60)
                        const endMin = Math.min((e.getTime() - dayStart) / 60000, END_HOUR * 60)
                        if (endMin <= startMin) return null
                        return (
                          <button
                            key={a.id}
                            onClick={() => setSelected(a)}
                            className={cn(
                              "absolute left-1 right-1 overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight hover:brightness-95",
                              STATUS_COLOR[a.status]
                            )}
                            style={{
                              top: ((startMin - START_HOUR * 60) / 60) * HOUR_PX,
                              height: Math.max(((endMin - startMin) / 60) * HOUR_PX - 2, 18),
                            }}
                          >
                            <span className="block font-semibold truncate">{a.customer_name ?? "Customer"}</span>
                            <span className="block truncate opacity-80">
                              {a.service_name} · {a.resource_name}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
              </div>
            </div>
          </div>
        )}
        {!appointments.isLoading && !callbacks.isLoading && !appointments.isError && visible.length === 0 && (callbacks.data?.events.length ?? 0) === 0 && (
          <p className="border-t border-border py-3 text-center text-xs text-stone-400">
            No appointments in this {mode}.
            {callbacks.data?.nearest_at ? (
              <>
                {" "}
                <button
                  type="button"
                  className="font-medium text-stone-700 underline underline-offset-2"
                  onClick={() => setAnchor(startOfDay(new Date(callbacks.data?.nearest_at as string)))}
                >
                  Show the request on {new Date(callbacks.data.nearest_at).toLocaleString("en-US", { month: "short" })} {new Date(callbacks.data.nearest_at).getDate()}
                </button>
              </>
            ) : null}
          </p>
        )}
      </div>

      {bookOpen && <BookDialog open onOpenChange={setBookOpen} initialDate={anchor} />}
      <AppointmentDialog appointment={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
