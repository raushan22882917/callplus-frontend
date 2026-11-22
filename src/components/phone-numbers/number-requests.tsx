"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiCancelNumberRequest, apiRequestNumber, type NumberRequest } from "@/lib/api/number-requests"
import { formatDate } from "@/lib/utils"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const NOTE_MAX = 500

/** Asks CallPlus for a number. A super admin assigns one from CallPlus's Exotel account, or declines. */
export function RequestNumberDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">{open && <RequestNumberForm onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  )
}

function RequestNumberForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient()
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const send = useMutation({
    mutationFn: () => apiRequestNumber(note.trim() || null),
    onSuccess: () => {
      toast.success("Request sent", { description: "We'll let you know here once a number is assigned." })
      qc.invalidateQueries({ queryKey: ["number-requests"] })
      onDone()
    },
    // The Free plan, the plan's number limit and an already pending request all come back with a message to show.
    onError: (err) => setError(getApiErrorMessage(err, "Could not send the request. Please try again.")),
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setError(null)
        send.mutate()
      }}
    >
      <DialogHeader>
        <DialogTitle>Request a number</DialogTitle>
        <DialogDescription>
          CallPlus will assign you an Indian number from its own Exotel account. There is nothing to set up in Exotel.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-1.5 py-4">
        <Label htmlFor="number-request-note">Note (optional)</Label>
        <Textarea
          id="number-request-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          placeholder="For example: a Bengaluru number for bookings"
        />
        <p className="text-[11px] text-stone-500">A city or what the number is for helps us pick the right one.</p>
        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={send.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={send.isPending}>
          {send.isPending ? "Sending..." : "Send request"}
        </Button>
      </DialogFooter>
    </form>
  )
}

const STATUS: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
  pending: { label: "Pending", variant: "info" },
  assigned: { label: "Assigned", variant: "success" },
  declined: { label: "Declined", variant: "destructive" },
  cancelled: { label: "Cancelled", variant: "outline" },
}

export function NumberRequestBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status.charAt(0).toUpperCase() + status.slice(1), variant: "outline" as const }
  return <Badge variant={s.variant}>{s.label}</Badge>
}

/** The business's requests for a CallPlus number, newest first. Pending ones can be cancelled. */
export function YourRequests({ requests, canManage }: { requests: NumberRequest[]; canManage: boolean }) {
  const qc = useQueryClient()
  const cancel = useMutation({
    mutationFn: apiCancelNumberRequest,
    onSuccess: () => {
      toast.success("Request cancelled")
      qc.invalidateQueries({ queryKey: ["number-requests"] })
    },
    onError: (err) => toast.error("Could not cancel the request", { description: getApiErrorMessage(err) }),
  })
  if (requests.length === 0) return null

  return (
    <section aria-labelledby="your-requests" className="mb-6">
      <h2 id="your-requests" className="mb-2 text-[14px] font-semibold tracking-[-0.01em] text-foreground">
        Your requests
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 text-[13px]">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <NumberRequestBadge status={r.status} />
                {r.status === "assigned" && r.phone_number && (
                  <span className="font-medium tabular-nums text-foreground">{r.phone_number}</span>
                )}
                <span className="text-stone-500">Requested {formatDate(r.created_at)}</span>
              </div>
              {r.note && <p className="text-stone-600">Your note: {r.note}</p>}
              {r.status === "declined" && (
                <p className="text-stone-600">{r.admin_note ? `CallPlus said: ${r.admin_note}` : "CallPlus did not leave a note."}</p>
              )}
            </div>
            {r.status === "pending" && canManage && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => cancel.mutate(r.id)}
                disabled={cancel.isPending && cancel.variables === r.id}
                aria-label={`Cancel request from ${formatDate(r.created_at)}`}
              >
                Cancel request
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
