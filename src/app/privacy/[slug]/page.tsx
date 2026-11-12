"use client"

import { useParams } from "next/navigation"
import { useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { ShieldCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  apiPublicNotice,
  apiPublicRequest,
  apiPublicRequestStatus,
  apiPublicWithdraw,
  REQUEST_KIND_LABELS,
  type RequestKind,
  type RequestStatusResult,
} from "@/lib/api/privacy"
import { getApiErrorMessage } from "@/lib/api/client"
import { formatDate } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const KINDS = Object.keys(REQUEST_KIND_LABELS) as RequestKind[]
const field = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm"

function RequestForm({ slug, days }: { slug: string; days: number }) {
  const [kind, setKind] = useState<RequestKind>("access")
  const [name, setName] = useState("")
  const [contact, setContact] = useState("")
  const [details, setDetails] = useState("")
  const [trap, setTrap] = useState("")
  const send = useMutation({
    mutationFn: () =>
      apiPublicRequest(slug, {
        kind,
        name: name.trim(),
        ...(contact.includes("@") ? { email: contact.trim() } : { phone: contact.trim() }),
        details: details.trim() || undefined,
        website: trap,
      }),
  })
  if (send.data) {
    return (
      <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
        <p className="font-medium">We have your request.</p>
        <p>
          Your reference is <strong className="font-mono">{send.data.reference}</strong>. Keep it to check progress below.
          We will answer within {days} days.
        </p>
      </div>
    )
  }
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        send.mutate()
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="pp-kind">What would you like us to do?</Label>
        <select id="pp-kind" className={field} value={kind} onChange={(e) => setKind(e.target.value as RequestKind)}>
          {KINDS.map((k) => (
            <option key={k} value={k}>{REQUEST_KIND_LABELS[k]}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pp-name">Your name</Label>
        <Input id="pp-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pp-contact">Phone number or email we hold for you</Label>
        <Input id="pp-contact" value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pp-details">Anything else we should know (optional)</Label>
        <Textarea id="pp-details" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={trap} onChange={(e) => setTrap(e.target.value)} />
      {send.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(send.error)}</p>}
      <p className="text-xs text-muted-foreground">We will check it is really you before showing or removing anything.</p>
      <Button type="submit" disabled={!name.trim() || !contact.trim() || send.isPending}>
        {send.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
        Send request
      </Button>
    </form>
  )
}

function StatusForm({ slug }: { slug: string }) {
  const [reference, setReference] = useState("")
  const [contact, setContact] = useState("")
  const check = useMutation<RequestStatusResult>({ mutationFn: () => apiPublicRequestStatus(slug, reference.trim(), contact.trim()) })
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        check.mutate()
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ps-ref">Reference</Label>
          <Input id="ps-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PR-1A2B3C4D" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ps-contact">Phone or email you used</Label>
          <Input id="ps-contact" value={contact} onChange={(e) => setContact(e.target.value)} />
        </div>
      </div>
      <Button type="submit" variant="outline" disabled={!reference.trim() || !contact.trim() || check.isPending}>Check progress</Button>
      {check.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(check.error)}</p>}
      {check.data && (
        <p role="status" className="rounded-md bg-muted/50 p-3 text-sm">
          {REQUEST_KIND_LABELS[check.data.kind]}: <strong>{check.data.status.replace("_", " ")}</strong>.{" "}
          {check.data.completed_at ? `Closed ${formatDate(check.data.completed_at)}. ${check.data.resolution ?? ""}` : `We will answer by ${formatDate(check.data.due_at)}.`}
        </p>
      )}
    </form>
  )
}

function WithdrawForm({ slug }: { slug: string }) {
  const [contact, setContact] = useState("")
  const withdraw = useMutation({
    mutationFn: () => apiPublicWithdraw(slug, contact.includes("@") ? { email: contact.trim() } : { phone: contact.trim() }),
  })
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        withdraw.mutate()
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="pw-contact">Phone number or email you gave us</Label>
        <Input id="pw-contact" value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      <Button type="submit" variant="outline" disabled={!contact.trim() || withdraw.isPending}>Withdraw my consent now</Button>
      {withdraw.isError && <p role="alert" className="text-sm text-destructive">{getApiErrorMessage(withdraw.error)}</p>}
      {withdraw.isSuccess && (
        <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">
          Done. We will not use these details for the purposes you agreed to, and will not call this number.
        </p>
      )}
    </form>
  )
}

export default function PublicPrivacyPage() {
  const { slug } = useParams<{ slug: string }>()
  const q = useQuery({ queryKey: ["public-privacy", slug], queryFn: () => apiPublicNotice(slug), retry: false })

  if (q.isLoading) return <main className="mx-auto max-w-2xl p-6 text-sm text-muted-foreground">Loading…</main>
  if (q.isError || !q.data) {
    return <main className="mx-auto max-w-2xl p-6 text-sm">We could not find a privacy notice at this address.</main>
  }
  const n = q.data
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-4 py-8 sm:p-8">
      <header className="space-y-2">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <ShieldCheck className="h-6 w-6" /> Privacy notice: {n.business}
        </h1>
        <p className="text-xs text-muted-foreground">Version {n.version}</p>
      </header>

      <section aria-labelledby="notice" className="space-y-2">
        <h2 id="notice" className="text-lg font-semibold">What we do with your data</h2>
        {n.lines.map((line) => (
          <p key={line} className="text-sm">{line}</p>
        ))}
        {n.address && <p className="text-sm">Our address: {n.address}</p>}
      </section>

      <section aria-labelledby="rights" className="space-y-2">
        <h2 id="rights" className="text-lg font-semibold">Your rights</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>See what we hold about you and who we share it with.</li>
          <li>Have wrong or incomplete details corrected.</li>
          <li>Have your details deleted.</li>
          <li>Withdraw your consent at any time, as easily as you gave it.</li>
          <li>Name someone to act for you if you die or cannot act yourself.</li>
          <li>Complain to us. If we do not resolve it, you can complain to the Data Protection Board of India.</li>
        </ul>
      </section>

      <section aria-labelledby="withdraw" className="space-y-3">
        <h2 id="withdraw" className="text-lg font-semibold">Withdraw consent</h2>
        <WithdrawForm slug={slug} />
      </section>

      <section aria-labelledby="request" className="space-y-3">
        <h2 id="request" className="text-lg font-semibold">Make a request or complaint</h2>
        <RequestForm slug={slug} days={n.sla_days} />
      </section>

      <section aria-labelledby="progress" className="space-y-3">
        <h2 id="progress" className="text-lg font-semibold">Check on a request</h2>
        <StatusForm slug={slug} />
      </section>

      {(n.officer.email || n.officer.phone) && (
        <footer className="border-t pt-4 text-sm">
          <p className="font-medium">{n.officer.title}</p>
          <p>{[n.officer.name, n.officer.email, n.officer.phone].filter(Boolean).join(" · ")}</p>
        </footer>
      )}
    </main>
  )
}
