"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { BellRing, Plus, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { StatusBadge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CARD,
  CustomerSelect,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  NativeSelect,
  PageHeader,
  Stat,
  errorText,
  toDateInputValue,
} from "@/components/operations/shared"
import {
  apiCreatePromise,
  apiGetOverduePromises,
  apiGetPromises,
  apiRemindPromise,
  apiUpdatePromise,
  type PaymentPromise,
  type PromiseStatus,
} from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"

function money(amount: string, currency: string) {
  return `${currency} ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
}

export default function CollectionsPage() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("payments.manage")
  const tenantId = currentTenant?.id
  const [filter, setFilter] = useState<"overdue" | "pending" | "all">("overdue")
  const [open, setOpen] = useState(false)
  const [customerId, setCustomerId] = useState("")
  const [amount, setAmount] = useState("")
  const [currency, setCurrency] = useState("INR")
  const [dueDate, setDueDate] = useState(() => toDateInputValue(new Date(Date.now() + 7 * 86400_000)))
  const [notes, setNotes] = useState("")

  const q = useQuery({
    queryKey: ["promises", tenantId, "all"],
    queryFn: () => apiGetPromises(),
    enabled: !!tenantId,
  })

  const overdueQuery = useQuery({
    queryKey: ["promises", tenantId, "overdue"],
    queryFn: apiGetOverduePromises,
    enabled: !!tenantId,
  })

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["promises"] })
    qc.invalidateQueries({ queryKey: ["follow-ups"] })
  }
  const create = useMutation({
    mutationFn: apiCreatePromise,
    onSuccess: () => {
      toast.success("Promise recorded", { description: "A reminder follow-up was scheduled." })
      invalidate()
      setOpen(false)
      setAmount("")
      setNotes("")
    },
    onError: (e) => toast.error(errorText(e, "Could not record promise")),
  })
  const update = useMutation({
    mutationFn: (v: { id: string; status: PromiseStatus }) => apiUpdatePromise(v.id, { status: v.status }),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorText(e)),
  })
  const remind = useMutation({
    mutationFn: (id: string) => apiRemindPromise(id),
    onSuccess: () => {
      toast.success("Reminder queued", { description: "It will be sent within a minute." })
      invalidate()
    },
    onError: (e) => toast.error(errorText(e)),
  })

  const all = q.data ?? []
  const pending = all.filter((p) => p.status === "pending")
  const overdue = overdueQuery.data ?? pending.filter((p) => p.overdue)
  const sum = (rows: PaymentPromise[]) =>
    rows.reduce((t, p) => t + Number(p.amount), 0).toLocaleString(undefined, { maximumFractionDigits: 2 })
  const shown = filter === "overdue" ? overdue : filter === "pending" ? pending : all

  return (
    <div className="space-y-6">
      <PageHeader
        active="collections"
        title="Collections"
        description="Promises to pay captured on calls, with overdue tracking and reminders."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => q.refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
            {canManage && (
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Record promise
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Stat label="Open promises" value={pending.length} />
        <Stat label="Open value" value={sum(pending)} />
        <Stat label="Overdue" value={overdue.length} tone="text-red-600" />
        <Stat label="Overdue value" value={sum(overdue)} tone="text-red-600" />
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="flex gap-1 p-3 border-b border-border">
          {(["overdue", "pending", "all"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                filter === v
                  ? "bg-primary text-white "
                  : "text-stone-500 hover:bg-stone-100"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        {q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState message={errorText(q.error)} onRetry={() => q.refetch()} />
        ) : shown.length === 0 ? (
          <EmptyState
            title={filter === "overdue" ? "Nothing overdue" : "No promises"}
            hint="Promises are recorded by the AI agent during calls or manually here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  {["Customer", "Amount", "Due", "Status", "Source", "Notes", ""].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {shown.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{p.customer_name ?? p.customer_id.slice(0, 8)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{money(p.amount, p.currency)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {new Date(`${p.due_date}T00:00:00`).toLocaleDateString()}
                      {p.overdue && <span className="ml-1.5 text-red-600">{p.days_overdue}d overdue</span>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 capitalize">{p.created_by}</td>
                    <td className="px-4 py-3 max-w-[14rem] truncate text-stone-500">{p.notes ?? "—"}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {canManage && p.status === "pending" && (
                        <>
                          <Button variant="ghost" size="sm" disabled={remind.isPending} onClick={() => remind.mutate(p.id)}>
                            <BellRing className="mr-1 h-3 w-3" />
                            Remind
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => update.mutate({ id: p.id, status: "kept" })}>
                            Paid
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => update.mutate({ id: p.id, status: "broken" })}>
                            Broken
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!customerId) {
                toast.error("Select a customer")
                return
              }
              create.mutate({
                customer_id: customerId,
                amount,
                currency,
                due_date: dueDate,
                notes: notes.trim() || undefined,
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Record promise to pay</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Field label="Customer">
                <CustomerSelect value={customerId} onChange={setCustomerId} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Field label="Amount">
                    <Input type="number" min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                  </Field>
                </div>
                <Field label="Currency">
                  <NativeSelect value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                  </NativeSelect>
                </Field>
              </div>
              <Field label="Promised by">
                <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
              </Field>
              <Field label="Notes">
                <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? "Saving..." : "Record promise"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
