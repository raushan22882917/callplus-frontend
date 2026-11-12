"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  apiCreateCategory,
  apiCreateSlaPolicy,
  apiDeleteCategory,
  apiDeleteSlaPolicy,
  apiGetCategories,
  apiGetSlaPolicies,
  apiUpdateSlaPolicy,
  type Priority,
  type SLAPolicy,
} from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { CARD, EmptyState, ErrorState, Field, LoadingState, NativeSelect, errorText } from "./shared"

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"]

function minutesLabel(m: number) {
  if (m % 1440 === 0) return `${m / 1440}d`
  if (m % 60 === 0) return `${m / 60}h`
  return `${m}m`
}

export function SlaPolicies() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("settings.manage")
  const tenantId = currentTenant?.id

  const policies = useQuery({
    queryKey: ["sla-policies", tenantId],
    queryFn: apiGetSlaPolicies,
    enabled: !!tenantId,
  })
  const categories = useQuery({
    queryKey: ["ticket-categories", tenantId],
    queryFn: apiGetCategories,
    enabled: !!tenantId,
  })

  const [open, setOpen] = useState(false)
  const [priority, setPriority] = useState<Priority>("high")
  const [first, setFirst] = useState("60")
  const [resolution, setResolution] = useState("480")
  const [bizOnly, setBizOnly] = useState(false)
  const [startHour, setStartHour] = useState("9")
  const [endHour, setEndHour] = useState("18")
  const [timezone, setTimezone] = useState("UTC")
  const [catName, setCatName] = useState("")
  const [catDept, setCatDept] = useState("")

  const invalidate = () => qc.invalidateQueries({ queryKey: ["sla-policies"] })
  const create = useMutation({
    mutationFn: apiCreateSlaPolicy,
    onSuccess: () => {
      toast.success("SLA policy created")
      invalidate()
      setOpen(false)
    },
    onError: (e) => toast.error(errorText(e, "Could not create policy")),
  })
  const toggle = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiUpdateSlaPolicy(id, { is_active }),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorText(e)),
  })
  const remove = useMutation({
    mutationFn: apiDeleteSlaPolicy,
    onSuccess: () => {
      toast.success("Policy deleted")
      invalidate()
    },
    onError: (e) => toast.error(errorText(e)),
  })
  const addCategory = useMutation({
    mutationFn: apiCreateCategory,
    onSuccess: () => {
      setCatName("")
      setCatDept("")
      qc.invalidateQueries({ queryKey: ["ticket-categories"] })
    },
    onError: (e) => toast.error(errorText(e, "Could not add category")),
  })
  const removeCategory = useMutation({
    mutationFn: apiDeleteCategory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ticket-categories"] }),
    onError: (e) => toast.error(errorText(e)),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    create.mutate({
      priority,
      first_response_minutes: Number(first),
      resolution_minutes: Number(resolution),
      business_hours_only: bizOnly,
      business_start_hour: Number(startHour),
      business_end_hour: Number(endHour),
      timezone,
      is_active: true,
    })
  }

  const used = new Set((policies.data ?? []).map((p) => p.priority))

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className={`${CARD} lg:col-span-2 overflow-hidden`}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">SLA policies</h2>
            <p className="text-xs text-stone-500">Applied automatically to new tickets by priority.</p>
          </div>
          {canManage && (
            <Button
              size="sm"
              disabled={used.size >= PRIORITIES.length}
              onClick={() => {
                setPriority(PRIORITIES.find((p) => !used.has(p)) ?? "high")
                setOpen(true)
              }}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New policy
            </Button>
          )}
        </div>
        {policies.isLoading ? (
          <LoadingState />
        ) : policies.isError ? (
          <ErrorState message={errorText(policies.error)} onRetry={() => policies.refetch()} />
        ) : (policies.data ?? []).length === 0 ? (
          <EmptyState
            title="No SLA policies yet"
            hint="Create one per priority so new tickets get first-response and resolution deadlines."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  {["Priority", "First response", "Resolution", "Clock", "Active", ""].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {(policies.data ?? []).map((p: SLAPolicy) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold capitalize text-stone-900">
                      {p.priority}
                    </td>
                    <td className="px-4 py-3">{minutesLabel(p.first_response_minutes)}</td>
                    <td className="px-4 py-3">{minutesLabel(p.resolution_minutes)}</td>
                    <td className="px-4 py-3 text-stone-500">
                      {p.business_hours_only
                        ? `Business hours ${p.business_start_hour}:00-${p.business_end_hour}:00 ${p.timezone}`
                        : "24/7"}
                    </td>
                    <td className="px-4 py-3">
                      <Switch
                        checked={p.is_active}
                        disabled={!canManage}
                        onCheckedChange={(v) => toggle.mutate({ id: p.id, is_active: v })}
                        aria-label={`Toggle ${p.priority} policy`}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete policy"
                          onClick={() => confirm("Delete this policy?") && remove.mutate(p.id)}
                        >
                          <Trash2 className="h-4 w-4 text-stone-400" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={`${CARD} p-4 space-y-3`}>
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Departments</h2>
          <p className="text-xs text-stone-500">Categories group SLA results by department.</p>
        </div>
        {categories.isLoading ? (
          <LoadingState />
        ) : categories.isError ? (
          <ErrorState message={errorText(categories.error)} onRetry={() => categories.refetch()} />
        ) : (categories.data ?? []).length === 0 ? (
          <p className="text-xs text-stone-400">No categories yet.</p>
        ) : (
          <ul className="divide-y divide-stone-200/60">
            {(categories.data ?? []).map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2 text-xs">
                <span>
                  <span className="font-medium text-stone-900">{c.name}</span>
                  <span className="text-stone-400"> · {c.department}</span>
                </span>
                {canManage && (
                  <button
                    aria-label={`Delete ${c.name}`}
                    onClick={() => removeCategory.mutate(c.id)}
                    className="text-stone-400 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {canManage && (
          <form
            className="space-y-2 pt-1"
            onSubmit={(e) => {
              e.preventDefault()
              if (catName.trim())
                addCategory.mutate({ name: catName.trim(), department: catDept.trim() || "General" })
            }}
          >
            <Input placeholder="Category name" value={catName} onChange={(e) => setCatName(e.target.value)} />
            <Input placeholder="Department" value={catDept} onChange={(e) => setCatDept(e.target.value)} />
            <Button type="submit" size="sm" variant="outline" disabled={addCategory.isPending}>
              Add category
            </Button>
          </form>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submit}>
            <DialogHeader>
              <DialogTitle>New SLA policy</DialogTitle>
              <DialogDescription className="text-xs">
                Deadlines are measured from ticket creation.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Field label="Priority">
                <NativeSelect value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                  {PRIORITIES.filter((p) => !used.has(p)).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="First response (minutes)">
                  <Input type="number" min={1} value={first} onChange={(e) => setFirst(e.target.value)} required />
                </Field>
                <Field label="Resolution (minutes)">
                  <Input
                    type="number"
                    min={1}
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    required
                  />
                </Field>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-700">
                  Count business hours only (Mon-Fri)
                </span>
                <Switch checked={bizOnly} onCheckedChange={setBizOnly} />
              </div>
              {bizOnly && (
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Start hour">
                    <Input type="number" min={0} max={23} value={startHour} onChange={(e) => setStartHour(e.target.value)} />
                  </Field>
                  <Field label="End hour">
                    <Input type="number" min={1} max={24} value={endHour} onChange={(e) => setEndHour(e.target.value)} />
                  </Field>
                  <Field label="Timezone">
                    <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
                  </Field>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? "Saving..." : "Create policy"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
