"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import {
  apiExportPrivacyRequest,
  apiFulfilPrivacyRequest,
  apiListPrivacyRequests,
  apiLogPrivacyRequest,
  apiRejectPrivacyRequest,
  apiVerifyPrivacyRequest,
  REQUEST_KIND_LABELS,
  type PrivacyRequest,
  type RequestKind,
  type RequestState,
} from "@/lib/api/privacy"
import { getApiErrorMessage } from "@/lib/api/client"
import { formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"

const STATE_BADGE: Record<RequestState, { label: string; variant: "info" | "warning" | "destructive" | "success" }> = {
  open: { label: "Open", variant: "info" },
  due_soon: { label: "Due soon", variant: "warning" },
  overdue: { label: "Overdue", variant: "destructive" },
  done: { label: "Closed", variant: "success" },
}

/** What "Do it" means for each kind, so the officer knows what will happen before clicking. */
const FULFIL_HELP: Record<RequestKind, string> = {
  erasure: "Deletes this person's customer record, calls, chats, enquiries, CRM leads and call audio. This cannot be undone.",
  withdraw_consent: "Stops using their details for the purposes they take back, and blocks their number from calls.",
  access: "Download their data, send it to them, then close the request with a note.",
  correction: "Correct their details in your records, then close the request with a note.",
  grievance: "Reply to them, then close the request with a note.",
  nominee: "Record who may act for them, then close the request with a note.",
}

function RequestRow({ row, onChanged }: { row: PrivacyRequest; onChanged: () => void }) {
  const [note, setNote] = useState("")
  const [confirming, setConfirming] = useState(false)
  // access, correction, grievance and nominee are closed by the officer with a note
  const needsNote = row.kind !== "erasure" && row.kind !== "withdraw_consent"
  const closed = row.state === "done"
  const done = () => {
    onChanged()
    setNote("")
    setConfirming(false)
  }
  const fail = (e: unknown) => toast.error(getApiErrorMessage(e))

  const verify = useMutation({ mutationFn: () => apiVerifyPrivacyRequest(row.id), onSuccess: () => { toast.success("Marked as verified"); done() }, onError: fail })
  const fulfil = useMutation({
    mutationFn: () => apiFulfilPrivacyRequest(row.id, note.trim() || undefined),
    onSuccess: (r) => { toast.success("Request completed", { description: r.resolution ?? undefined }); done() },
    onError: fail,
  })
  const reject = useMutation({ mutationFn: () => apiRejectPrivacyRequest(row.id, note.trim()), onSuccess: () => { toast.success("Request rejected"); done() }, onError: fail })
  const download = useMutation({
    mutationFn: () => apiExportPrivacyRequest(row.id),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${row.reference}.zip`
      a.click()
      URL.revokeObjectURL(url)
    },
    onError: fail,
  })

  const badge = STATE_BADGE[row.state]
  return (
    <li className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs">{row.reference}</span>
        <Badge variant={badge.variant}>{badge.label}</Badge>
        <span className="text-sm font-medium">{REQUEST_KIND_LABELS[row.kind]}</span>
        <span className="ml-auto text-xs text-muted-foreground">
          {closed ? `Closed ${formatDate(row.completed_at)}` : `Answer by ${formatDate(row.due_at)}`}
        </span>
      </div>
      <p className="text-sm">
        {row.subject_name}
        <span className="text-muted-foreground">
          {" "}
          · {[row.subject_email, row.subject_phone].filter(Boolean).join(" · ")}
          {row.customer_id ? " · found in your customers" : " · not found in your customers"}
        </span>
      </p>
      {row.details && <p className="rounded bg-muted/50 p-2 text-sm">{row.details}</p>}
      {closed ? (
        row.resolution && <p className="text-sm text-muted-foreground">Outcome: {row.resolution}</p>
      ) : (
        <div className="space-y-3">
          {!row.verified_at ? (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted-foreground">
                First confirm who is asking, for example by calling the number or writing to the email you already hold for them.
              </p>
              <Button size="sm" variant="outline" onClick={() => verify.mutate()} disabled={verify.isPending}>
                I have confirmed their identity
              </Button>
            </div>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">{FULFIL_HELP[row.kind]}</p>
              <div className="space-y-1.5">
                <Label htmlFor={`note-${row.id}`}>
                  {needsNote ? "Note for the person (what you did)" : "Note (optional, or the reason if you reject)"}
                </Label>
                <Textarea id={`note-${row.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {row.kind === "access" && row.customer_id && (
                  <Button size="sm" variant="outline" onClick={() => download.mutate()} disabled={download.isPending}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> Download their data
                  </Button>
                )}
                {row.kind === "erasure" ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => (confirming ? fulfil.mutate() : setConfirming(true))}
                    disabled={fulfil.isPending}
                  >
                    {fulfil.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    {confirming ? "Yes, delete permanently" : "Delete their data"}
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => fulfil.mutate()} disabled={fulfil.isPending || (needsNote && note.trim().length < 3)}>
                    {fulfil.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    {needsNote ? "Mark as done" : "Do it"}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => reject.mutate()} disabled={note.trim().length < 3 || reject.isPending} title="Write the reason in the note first">
                  Reject with the note as reason
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </li>
  )
}

const KINDS = Object.keys(REQUEST_KIND_LABELS) as RequestKind[]

function LogForm({ onLogged }: { onLogged: () => void }) {
  const [kind, setKind] = useState<RequestKind>("access")
  const [name, setName] = useState("")
  const [contact, setContact] = useState("")
  const [details, setDetails] = useState("")
  const log = useMutation({
    mutationFn: () =>
      apiLogPrivacyRequest({
        kind,
        name: name.trim(),
        ...(contact.includes("@") ? { email: contact.trim() } : { phone: contact.trim() }),
        details: details.trim() || undefined,
      }),
    onSuccess: (r) => {
      toast.success(`Logged as ${r.reference}`)
      setName("")
      setContact("")
      setDetails("")
      onLogged()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        log.mutate()
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="lr-kind">What they ask for</Label>
        <select id="lr-kind" value={kind} onChange={(e) => setKind(e.target.value as RequestKind)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
          {KINDS.map((k) => (
            <option key={k} value={k}>{REQUEST_KIND_LABELS[k]}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lr-name">Their name</Label>
        <Input id="lr-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lr-contact">Phone or email</Label>
        <Input id="lr-contact" value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="lr-details">Details (optional)</Label>
        <Input id="lr-details" value={details} onChange={(e) => setDetails(e.target.value)} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={!name.trim() || !contact.trim() || log.isPending}>Log request</Button>
      </div>
    </form>
  )
}

export function RequestsPanel() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["privacy-requests"], queryFn: () => apiListPrivacyRequests() })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["privacy-requests"] })
    qc.invalidateQueries({ queryKey: ["privacy-checklist"] })
  }
  const open = (q.data ?? []).filter((r) => r.state !== "done")
  const closed = (q.data ?? []).filter((r) => r.state === "done")
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log a request you received elsewhere</CardTitle>
          <CardDescription>
            Requests made on your public privacy page appear here by themselves. Use this for ones that arrive by phone, email or post.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LogForm onLogged={refresh} />
        </CardContent>
      </Card>
      {q.isLoading && <Skeleton className="h-32 w-full" />}
      {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
      {q.data && (
        <>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Waiting for you ({open.length})</h2>
            {open.length === 0 && <p className="text-sm text-muted-foreground">Nothing is waiting.</p>}
            <ul className="space-y-3">
              {open.map((r) => (
                <RequestRow key={r.id} row={r} onChanged={refresh} />
              ))}
            </ul>
          </section>
          {closed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold">Closed ({closed.length})</h2>
              <ul className="space-y-3">
                {closed.map((r) => (
                  <RequestRow key={r.id} row={r} onChanged={refresh} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
