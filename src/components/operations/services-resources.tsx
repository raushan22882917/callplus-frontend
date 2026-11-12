"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  apiCreateResource,
  apiCreateService,
  apiDeleteResource,
  apiDeleteService,
  apiGetResources,
  apiGetServices,
  apiUpdateResource,
  apiUpdateService,
  type AppointmentResource,
  type BookableService,
  type WorkingHours,
} from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { CARD, EmptyState, ErrorState, Field, LoadingState, NativeSelect, errorText } from "./shared"

const DAYS = [
  ["mon", "Mon"],
  ["tue", "Tue"],
  ["wed", "Wed"],
  ["thu", "Thu"],
  ["fri", "Fri"],
  ["sat", "Sat"],
  ["sun", "Sun"],
] as const

const DEFAULT_HOURS: WorkingHours = Object.fromEntries(
  ["mon", "tue", "wed", "thu", "fri"].map((d) => [d, [["09:00", "17:00"]]])
)

function summarizeHours(h: WorkingHours) {
  const days = DAYS.filter(([k]) => (h[k] ?? []).length > 0).map(([, l]) => l)
  return days.length ? days.join(", ") : "No working hours"
}

function ServiceSection({ canManage }: { canManage: boolean }) {
  const qc = useQueryClient()
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const q = useQuery({ queryKey: ["op-services", tenantId], queryFn: apiGetServices, enabled: !!tenantId })
  const [editing, setEditing] = useState<BookableService | "new" | null>(null)
  const [name, setName] = useState("")
  const [duration, setDuration] = useState("30")
  const [price, setPrice] = useState("0")
  const [description, setDescription] = useState("")

  const invalidate = () => qc.invalidateQueries({ queryKey: ["op-services"] })
  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        description: description.trim() || undefined,
        duration_minutes: Number(duration),
        price,
      }
      return editing && editing !== "new" ? apiUpdateService(editing.id, body) : apiCreateService(body)
    },
    onSuccess: () => {
      toast.success("Service saved")
      invalidate()
      setEditing(null)
    },
    onError: (e) => toast.error(errorText(e, "Could not save service")),
  })
  const toggle = useMutation({
    mutationFn: (s: BookableService) => apiUpdateService(s.id, { is_active: !s.is_active }),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: apiDeleteService,
    onSuccess: () => {
      toast.success("Service deleted")
      invalidate()
    },
    onError: (e) => toast.error(errorText(e)),
  })

  const open = (s: BookableService | "new") => {
    setEditing(s)
    if (s === "new") {
      setName("")
      setDuration("30")
      setPrice("0")
      setDescription("")
    } else {
      setName(s.name)
      setDuration(String(s.duration_minutes))
      setPrice(s.price)
      setDescription(s.description ?? "")
    }
  }

  return (
    <div className={`${CARD} overflow-hidden`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-sm font-semibold text-stone-900">Services</h2>
        {canManage && (
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add service
          </Button>
        )}
      </div>
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={errorText(q.error)} onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 ? (
        <EmptyState title="No services yet" hint="Add what customers can book, with its duration and price." />
      ) : (
        <ul className="divide-y divide-stone-200/60">
          {(q.data ?? []).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div>
                <p className="font-medium text-stone-900">{s.name}</p>
                <p className="text-stone-500">
                  {s.duration_minutes} min · {Number(s.price).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={s.is_active} disabled={!canManage} onCheckedChange={() => toggle.mutate(s)} aria-label={`Toggle ${s.name}`} />
                {canManage && (
                  <>
                    <Button variant="ghost" size="icon" aria-label="Edit service" onClick={() => open(s)}>
                      <Pencil className="h-4 w-4 text-stone-400" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete service"
                      onClick={() => confirm(`Delete ${s.name}?`) && remove.mutate(s.id)}
                    >
                      <Trash2 className="h-4 w-4 text-stone-400" />
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate()
            }}
          >
            <DialogHeader>
              <DialogTitle>{editing === "new" ? "Add service" : "Edit service"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Field label="Name">
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Duration (minutes)">
                  <Input type="number" min={5} value={duration} onChange={(e) => setDuration(e.target.value)} required />
                </Field>
                <Field label="Price">
                  <Input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
                </Field>
              </div>
              <Field label="Description">
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function HoursEditor({ value, onChange }: { value: WorkingHours; onChange: (v: WorkingHours) => void }) {
  return (
    <div className="space-y-1.5">
      {DAYS.map(([key, label]) => {
        const windows = value[key] ?? []
        const setWindows = (w: string[][]) => onChange({ ...value, [key]: w })
        return (
          <div key={key} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="w-9 font-medium text-stone-700">{label}</span>
            {windows.length === 0 && <span className="text-stone-400">Closed</span>}
            {windows.map((w, i) => (
              <span key={i} className="flex items-center gap-1">
                <Input
                  type="time"
                  className="h-8 w-28"
                  value={w[0]}
                  onChange={(e) => setWindows(windows.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))}
                />
                -
                <Input
                  type="time"
                  className="h-8 w-28"
                  value={w[1]}
                  onChange={(e) => setWindows(windows.map((x, j) => (j === i ? [x[0], e.target.value] : x)))}
                />
                <button
                  type="button"
                  aria-label="Remove window"
                  className="text-stone-400 hover:text-red-500"
                  onClick={() => setWindows(windows.filter((_, j) => j !== i))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            <button
              type="button"
              className="text-emerald-700 hover:underline"
              onClick={() => setWindows([...windows, windows.length ? ["13:00", "17:00"] : ["09:00", "17:00"]])}
            >
              + hours
            </button>
          </div>
        )
      })}
    </div>
  )
}

function ResourceSection({ canManage }: { canManage: boolean }) {
  const qc = useQueryClient()
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const q = useQuery({ queryKey: ["op-resources", tenantId], queryFn: apiGetResources, enabled: !!tenantId })
  const [editing, setEditing] = useState<AppointmentResource | "new" | null>(null)
  const [name, setName] = useState("")
  const [kind, setKind] = useState("staff")
  const [timezone, setTimezone] = useState("UTC")
  const [hours, setHours] = useState<WorkingHours>(DEFAULT_HOURS)

  const invalidate = () => qc.invalidateQueries({ queryKey: ["op-resources"] })
  const save = useMutation({
    mutationFn: () => {
      const cleaned = Object.fromEntries(Object.entries(hours).filter(([, w]) => w.length > 0))
      const body = { name: name.trim(), kind, timezone, working_hours: cleaned }
      return editing && editing !== "new"
        ? apiUpdateResource(editing.id, body as Partial<AppointmentResource>)
        : apiCreateResource(body)
    },
    onSuccess: () => {
      toast.success("Resource saved")
      invalidate()
      setEditing(null)
    },
    onError: (e) => toast.error(errorText(e, "Could not save resource")),
  })
  const toggle = useMutation({
    mutationFn: (r: AppointmentResource) => apiUpdateResource(r.id, { is_active: !r.is_active }),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: apiDeleteResource,
    onSuccess: () => {
      toast.success("Resource deleted")
      invalidate()
    },
    onError: (e) => toast.error(errorText(e)),
  })

  const open = (r: AppointmentResource | "new") => {
    setEditing(r)
    if (r === "new") {
      setName("")
      setKind("staff")
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")
      setHours(DEFAULT_HOURS)
    } else {
      setName(r.name)
      setKind(r.kind)
      setTimezone(r.timezone)
      setHours(r.working_hours)
    }
  }

  return (
    <div className={`${CARD} overflow-hidden`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="text-sm font-semibold text-stone-900">Staff, chairs and rooms</h2>
        {canManage && (
          <Button size="sm" onClick={() => open("new")}>
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add resource
          </Button>
        )}
      </div>
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={errorText(q.error)} onRetry={() => q.refetch()} />
      ) : (q.data ?? []).length === 0 ? (
        <EmptyState title="No resources yet" hint="Add a staff member, chair or room with working hours so slots can be offered." />
      ) : (
        <ul className="divide-y divide-stone-200/60">
          {(q.data ?? []).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
              <div>
                <p className="font-medium text-stone-900">
                  {r.name} <span className="text-stone-400 capitalize">· {r.kind}</span>
                </p>
                <p className="text-stone-500">
                  {summarizeHours(r.working_hours)} · {r.timezone}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={r.is_active} disabled={!canManage} onCheckedChange={() => toggle.mutate(r)} aria-label={`Toggle ${r.name}`} />
                {canManage && (
                  <>
                    <Button variant="ghost" size="icon" aria-label="Edit resource" onClick={() => open(r)}>
                      <Pencil className="h-4 w-4 text-stone-400" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete resource"
                      onClick={() => confirm(`Delete ${r.name}?`) && remove.mutate(r.id)}
                    >
                      <Trash2 className="h-4 w-4 text-stone-400" />
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save.mutate()
            }}
          >
            <DialogHeader>
              <DialogTitle>{editing === "new" ? "Add resource" : "Edit resource"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Field label="Name">
                    <Input value={name} onChange={(e) => setName(e.target.value)} required />
                  </Field>
                </div>
                <Field label="Type">
                  <NativeSelect value={kind} onChange={(e) => setKind(e.target.value)}>
                    <option value="staff">Staff</option>
                    <option value="chair">Chair</option>
                    <option value="room">Room</option>
                  </NativeSelect>
                </Field>
              </div>
              <Field label="Timezone (IANA, e.g. Asia/Kolkata)">
                <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} required />
              </Field>
              <Field label="Working hours">
                <HoursEditor value={hours} onChange={setHours} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function ServicesResources({ canManage }: { canManage: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ServiceSection canManage={canManage} />
      <ResourceSection canManage={canManage} />
    </div>
  )
}
