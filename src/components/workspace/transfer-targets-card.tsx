"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Pencil, Phone, Plus, Trash2 } from "lucide-react"
import {
  apiCreateTransferTarget,
  apiDeleteTransferTarget,
  apiListTransferTargets,
  apiUpdateTransferTarget,
  type TransferTarget,
} from "@/lib/api/workspace"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyNote } from "@/components/workspace/common"

const E164 = /^\+[1-9]\d{6,14}$/

/** The numbers a transferred call rings when nobody on the team has a phone number set. */
export function TransferTargetsCard() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("agents.manage")
  const [editing, setEditing] = useState<TransferTarget | "new" | null>(null)
  const [deleting, setDeleting] = useState<TransferTarget | null>(null)

  const query = useQuery({
    queryKey: ["transfer-targets", currentTenant?.id],
    queryFn: apiListTransferTargets,
    enabled: !!currentTenant?.id,
  })

  const toggle = useMutation({
    mutationFn: (t: TransferTarget) => apiUpdateTransferTarget(t.id, { is_active: !t.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["transfer-targets"] }),
    onError: (err: ApiErrorLike) => toast.error(getApiErrorMessage(err, "Could not update the number")),
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiDeleteTransferTarget(id),
    onSuccess: () => {
      toast.success("Transfer number removed")
      qc.invalidateQueries({ queryKey: ["transfer-targets"] })
      setDeleting(null)
    },
    onError: (err: ApiErrorLike) => {
      toast.error(getApiErrorMessage(err, "Could not remove the number"))
      setDeleting(null)
    },
  })

  const targets = [...(query.data ?? [])].sort((a, b) => a.priority - b.priority)

  return (
    <Card className="border border-border">
      <div className="flex items-start justify-between gap-3 border-b border-stone-200 p-4">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">Transfer numbers</h2>
          <p className="mt-1 text-[11px] text-stone-500">
            Where the AI sends a call when a customer asks for a person and no team member has a phone number set. Lower priority rings first.
          </p>
        </div>
        {canManage && (
          <Button size="sm" variant="outline" className="shrink-0 text-xs" onClick={() => setEditing("new")}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add number
          </Button>
        )}
      </div>

      {query.isLoading ? (
        <div className="flex justify-center py-8">
          <Spinner className="h-5 w-5 animate-spin text-stone-400" />
        </div>
      ) : query.isError ? (
        <p role="alert" className="p-4 text-xs text-red-500">
          {getApiErrorMessage(query.error, "Could not load transfer numbers")}
        </p>
      ) : targets.length === 0 ? (
        <EmptyNote>No transfer numbers yet. Add one so the AI has someone to hand callers to.</EmptyNote>
      ) : (
        <ul className="divide-y divide-stone-100">
          {targets.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stone-100 text-stone-500">
                <Phone className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-stone-900">{t.name}</p>
                <p className="font-mono text-[11px] text-stone-500">
                  {t.phone_number} · priority {t.priority}
                </p>
              </div>
              <Switch
                checked={t.is_active}
                disabled={!canManage || toggle.isPending}
                onCheckedChange={() => toggle.mutate(t)}
                aria-label={`${t.is_active ? "Pause" : "Enable"} ${t.name}`}
              />
              {canManage && (
                <div className="flex items-center">
                  <Button size="sm" variant="ghost" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-stone-500 hover:text-red-500"
                    aria-label={`Remove ${t.name}`}
                    onClick={() => setDeleting(t)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <TargetDialog key={editing === "new" ? "new" : editing.id} target={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}

      <Dialog open={deleting !== null} onOpenChange={(o) => !o && !remove.isPending && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove {deleting?.name}?</DialogTitle>
            <DialogDescription>Calls will no longer be transferred to {deleting?.phone_number}.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => deleting && remove.mutate(deleting.id)}>
              {remove.isPending ? "Removing..." : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function TargetDialog({ target, onClose }: { target: TransferTarget | null; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(target?.name ?? "")
  const [phone, setPhone] = useState(target?.phone_number ?? "")
  const [priority, setPriority] = useState(String(target?.priority ?? 100))
  const [touched, setTouched] = useState(false)

  const phoneOk = E164.test(phone.trim())
  const priorityNum = Number(priority)
  const priorityOk = Number.isInteger(priorityNum) && priorityNum >= 0 && priorityNum <= 10000
  const valid = name.trim().length > 0 && phoneOk && priorityOk

  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), phone_number: phone.trim(), priority: priorityNum }
      return target ? apiUpdateTransferTarget(target.id, body) : apiCreateTransferTarget(body)
    },
    onSuccess: () => {
      toast.success(target ? "Transfer number updated" : "Transfer number added")
      qc.invalidateQueries({ queryKey: ["transfer-targets"] })
      onClose()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not save", { description: getApiErrorMessage(err, "Please check the details.") }),
  })

  return (
    <Dialog open onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            setTouched(true)
            if (valid) save.mutate()
          }}
        >
          <DialogHeader>
            <DialogTitle>{target ? "Edit transfer number" : "Add a transfer number"}</DialogTitle>
            <DialogDescription>A person or desk the AI can hand a live call to.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="tt-name">Name</Label>
            <Input id="tt-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Front desk" maxLength={100} autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tt-phone">Phone number</Label>
            <Input
              id="tt-phone"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919876543210"
              className="font-mono"
              aria-invalid={touched && !phoneOk}
            />
            <p className={`text-[11px] ${touched && !phoneOk ? "text-red-500" : "text-stone-500"}`}>
              Include the country code, like +91 for India.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tt-priority">Priority</Label>
            <Input
              id="tt-priority"
              type="number"
              min={0}
              max={10000}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              aria-invalid={touched && !priorityOk}
            />
            <p className="text-[11px] text-stone-500">Lower numbers ring first.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving..." : target ? "Save" : "Add number"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
