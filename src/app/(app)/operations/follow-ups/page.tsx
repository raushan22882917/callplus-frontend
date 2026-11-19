"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Play, Plus, RefreshCw, X } from "lucide-react"
import { toast } from "sonner"
import { Badge, StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  toLocalInputValue,
} from "@/components/operations/shared"
import {
  apiCreateFollowUp,
  apiGetFollowUps,
  autoProgress,
  apiRunFollowUp,
  apiUpdateFollowUp,
  type FollowUpChannel,
} from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { AiWrite } from "@/components/ai/ai-write";

export default function FollowUpsPage() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("customers.manage")
  const tenantId = currentTenant?.id
  const [status, setStatus] = useState("")
  const [channel, setChannel] = useState("")
  const [open, setOpen] = useState(false)

  const [customerId, setCustomerId] = useState("")
  const [newChannel, setNewChannel] = useState<FollowUpChannel>("whatsapp")
  const [dueAt, setDueAt] = useState(() => toLocalInputValue(new Date(Date.now() + 3600_000)))
  const [message, setMessage] = useState("")
  const [subject, setSubject] = useState("")
  const [goal, setGoal] = useState("")
  const [purpose, setPurpose] = useState<"marketing" | "service">("marketing")
  const [waitMinutes, setWaitMinutes] = useState(120)

  const q = useQuery({
    queryKey: ["follow-ups", tenantId, status, channel],
    queryFn: () => apiGetFollowUps({ status: status || undefined, channel: channel || undefined }),
    enabled: !!tenantId,
    refetchInterval: 30_000,
  })
  const all = useQuery({
    queryKey: ["follow-ups", tenantId, "", ""],
    queryFn: () => apiGetFollowUps(),
    enabled: !!tenantId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ["follow-ups"] })
  const create = useMutation({
    mutationFn: apiCreateFollowUp,
    onSuccess: () => {
      toast.success("Follow-up scheduled")
      invalidate()
      setOpen(false)
      setMessage("")
      setSubject("")
    },
    onError: (e) => toast.error(errorText(e, "Could not schedule")),
  })
  const update = useMutation({
    mutationFn: (v: { id: string; status: "pending" | "cancelled" }) => apiUpdateFollowUp(v.id, { status: v.status }),
    onSuccess: invalidate,
    onError: (e) => toast.error(errorText(e)),
  })
  const run = useMutation({
    mutationFn: apiRunFollowUp,
    onSuccess: (f) => {
      if (f.status === "done") toast.success("Follow-up sent")
      else toast.error("Follow-up did not complete", { description: f.last_error ?? undefined })
      invalidate()
    },
    onError: (e) => toast.error(errorText(e)),
  })

  const counts = (all.data ?? []).reduce<Record<string, number>>((acc, f) => {
    acc[f.status] = (acc[f.status] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <PageHeader
        active="follow-ups"
        title="Follow-ups"
        description="Scheduled calls and messages. Due follow-ups run automatically every minute."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => invalidate()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
            {canManage && (
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Schedule follow-up
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Stat label="Pending" value={counts.pending ?? 0} tone="text-blue-600" />
        <Stat label="Done" value={counts.done ?? 0} tone="text-emerald-600" />
        <Stat label="Failed" value={counts.failed ?? 0} tone="text-red-600" />
        <Stat label="Cancelled" value={counts.cancelled ?? 0} />
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap gap-2 p-3 border-b border-border">
          <NativeSelect className="w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {["pending", "done", "failed", "cancelled"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect className="w-40" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="">All channels</option>
            {["call", "whatsapp", "sms", "email", "auto"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </NativeSelect>
        </div>
        {q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState message={errorText(q.error)} onRetry={() => q.refetch()} />
        ) : (q.data ?? []).length === 0 ? (
          <EmptyState title="No follow-ups" hint="Schedule one, or let the AI agent and workflows create them." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  {["Customer", "Channel", "Due", "Status", "Source", "Message / result", ""].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {(q.data ?? []).map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-medium text-stone-900">{f.customer_name ?? f.customer_id.slice(0, 8)}</td>
                    <td className="px-4 py-3 capitalize">{f.channel === "auto" ? "AI picks" : f.channel}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{new Date(f.due_at).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={f.status} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline">{f.created_by}</Badge>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="line-clamp-2 text-stone-600">{f.channel === "auto" ? (f.payload.goal ?? f.payload.message ?? "—") : (f.payload.message ?? "—")}</p>
                      {autoProgress(f) && <p className="text-[12px] text-stone-500">{autoProgress(f)}</p>}
                      {f.last_error && <p className="text-red-600 line-clamp-2">{f.last_error}</p>}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {canManage && f.status === "pending" && (
                        <>
                          <Button variant="ghost" size="sm" disabled={run.isPending} onClick={() => run.mutate(f.id)}>
                            <Play className="mr-1 h-3 w-3" />
                            Run now
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => update.mutate({ id: f.id, status: "cancelled" })}>
                            <X className="mr-1 h-3 w-3" />
                            Cancel
                          </Button>
                        </>
                      )}
                      {canManage && f.status === "failed" && (
                        <Button variant="ghost" size="sm" onClick={() => update.mutate({ id: f.id, status: "pending" })}>
                          Retry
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
                channel: newChannel,
                due_at: new Date(dueAt).toISOString(),
                message: newChannel === "auto" ? undefined : message.trim() || undefined,
                subject: subject.trim() || undefined,
                ...(newChannel === "auto" ? { goal: goal.trim(), purpose, fallback_after_minutes: waitMinutes } : {}),
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Schedule follow-up</DialogTitle>
              <DialogDescription className="text-xs">
                SMS needs an SMS provider and email needs a mailbox or provider connected; otherwise it is marked failed with the reason.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Field label="Customer">
                <CustomerSelect value={customerId} onChange={setCustomerId} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Channel">
                  <NativeSelect value={newChannel} onChange={(e) => setNewChannel(e.target.value as FollowUpChannel)}>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="call">AI call</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                    <option value="auto">AI picks the channel</option>
                  </NativeSelect>
                </Field>
                <Field label="When">
                  <Input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} required />
                </Field>
              </div>
              {newChannel === "email" && (
                <Field label="Subject">
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
                </Field>
              )}
              {newChannel === "auto" && (
                <>
                  <Field label="What should the message achieve?">
                    <Textarea rows={3} value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={1000} required placeholder="We missed their call. Say sorry and offer a time to talk." />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Kind of message">
                      <NativeSelect value={purpose} onChange={(e) => setPurpose(e.target.value as "marketing" | "service")}>
                        <option value="marketing">Marketing (skips people who opted out)</option>
                        <option value="service">Service (a reminder or receipt)</option>
                      </NativeSelect>
                    </Field>
                    <Field label="Try the next channel after (minutes)">
                      <Input type="number" min={5} max={10080} value={waitMinutes} onChange={(e) => setWaitMinutes(Math.min(10080, Math.max(5, parseInt(e.target.value, 10) || 5)))} />
                    </Field>
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    The AI writes the message and picks WhatsApp, SMS or email. If they do not answer, it tries the next one. Nothing is sent between 9pm and 9am.
                  </p>
                </>
              )}
              {newChannel !== "call" && newChannel !== "auto" && (
                <Field label="Message">
                  <div className="flex justify-end">
                    <AiWrite kind="message" value={message} onApply={setMessage} context={{ Channel: newChannel }} />
                  </div>
                  <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} required />
                </Field>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? "Scheduling..." : "Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
