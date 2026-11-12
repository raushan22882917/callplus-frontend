"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  apiBreachDraft,
  apiListBreaches,
  apiLogBreach,
  apiUpdateBreach,
  type Breach,
  type BreachDraft,
  type BreachState,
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

const STATE: Record<BreachState, { label: string; variant: "warning" | "destructive" | "success" | "secondary" }> = {
  report_due: { label: "Report due", variant: "warning" },
  overdue: { label: "Report overdue", variant: "destructive" },
  reported: { label: "Reported to the Board", variant: "success" },
  closed: { label: "Closed", variant: "secondary" },
}

function BreachRow({ row, onChanged }: { row: Breach; onChanged: () => void }) {
  const [draft, setDraft] = useState<BreachDraft | null>(null)
  const [reference, setReference] = useState("")
  const [how, setHow] = useState("")
  const fail = (e: unknown) => toast.error(getApiErrorMessage(e))
  const update = useMutation({
    mutationFn: (data: Parameters<typeof apiUpdateBreach>[1]) => apiUpdateBreach(row.id, data),
    onSuccess: () => { toast.success("Updated"); onChanged() },
    onError: fail,
  })
  const drafts = useMutation({ mutationFn: () => apiBreachDraft(row.id), onSuccess: setDraft, onError: fail })
  const state = STATE[row.state]
  return (
    <li className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">{row.title}</span>
        <Badge variant={state.variant}>{state.label}</Badge>
        <span className="ml-auto text-xs text-muted-foreground">Found {formatDate(row.discovered_at)}</span>
      </div>
      <p className="text-sm">{row.description}</p>
      {row.state !== "closed" && !row.board_notified_at && (
        <p className="text-xs text-muted-foreground">
          Detailed report to the Data Protection Board due by <strong>{formatDate(row.report_due_at)}</strong>.
        </p>
      )}
      {row.state !== "closed" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => drafts.mutate()} disabled={drafts.isPending}>
              Draft the notices
            </Button>
          </div>
          {draft && (
            <div className="space-y-2 text-xs">
              <p className="font-medium">Message to the people affected</p>
              <pre className="whitespace-pre-wrap rounded bg-muted/50 p-2">{draft.to_people}</pre>
              <p className="font-medium">Points for the Board report</p>
              <pre className="overflow-auto rounded bg-muted/50 p-2">{JSON.stringify(draft.to_board, null, 2)}</pre>
            </div>
          )}
          {!row.board_notified_at && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor={`bref-${row.id}`}>Board acknowledgement number (optional)</Label>
                <Input id={`bref-${row.id}`} value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
              <Button size="sm" onClick={() => update.mutate({ board_notified: true, ...(reference.trim() ? { board_reference: reference.trim() } : {}) })} disabled={update.isPending}>
                I have reported it to the Board
              </Button>
            </div>
          )}
          {!row.principals_notified_at && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-60 flex-1 space-y-1.5">
                <Label htmlFor={`how-${row.id}`}>How you told the people affected</Label>
                <Input id={`how-${row.id}`} value={how} onChange={(e) => setHow(e.target.value)} placeholder="Email on 3 Nov" />
              </div>
              <Button size="sm" variant="outline" onClick={() => update.mutate({ principals_notified: true, ...(how.trim() ? { principals_notified_how: how.trim() } : {}) })} disabled={update.isPending}>
                I have told them
              </Button>
            </div>
          )}
          <Button size="sm" variant="ghost" onClick={() => update.mutate({ closed: true })} disabled={update.isPending}>
            Close this incident
          </Button>
        </div>
      )}
    </li>
  )
}

function LogForm({ onLogged }: { onLogged: () => void }) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [categories, setCategories] = useState("")
  const [people, setPeople] = useState("")
  const [impact, setImpact] = useState("")
  const [mitigation, setMitigation] = useState("")
  const log = useMutation({
    mutationFn: () =>
      apiLogBreach({
        title: title.trim(),
        description: description.trim(),
        data_categories: categories.split(",").map((c) => c.trim()).filter(Boolean),
        approx_people: people.trim() ? parseInt(people, 10) : null,
        likely_impact: impact.trim() || null,
        mitigation: mitigation.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Incident logged. The 72-hour clock started when you found it.")
      setTitle(""); setDescription(""); setCategories(""); setPeople(""); setImpact(""); setMitigation("")
      onLogged()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const valid = title.trim().length >= 3 && description.trim().length >= 10
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (valid) log.mutate() }}>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="br-title">What happened, in a few words</Label>
        <Input id="br-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="br-desc">Describe it (what, how, when, where)</Label>
        <Textarea id="br-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="br-cat">Kinds of data involved (comma separated)</Label>
        <Input id="br-cat" value={categories} onChange={(e) => setCategories(e.target.value)} placeholder="names, phone numbers" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="br-people">Roughly how many people</Label>
        <Input id="br-people" type="number" min={0} value={people} onChange={(e) => setPeople(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="br-impact">Likely harm to them</Label>
        <Input id="br-impact" value={impact} onChange={(e) => setImpact(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="br-mit">What you have done about it</Label>
        <Input id="br-mit" value={mitigation} onChange={(e) => setMitigation(e.target.value)} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={!valid || log.isPending}>Log incident</Button>
      </div>
    </form>
  )
}

export function BreachesPanel() {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["privacy-breaches"], queryFn: apiListBreaches })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["privacy-breaches"] })
    qc.invalidateQueries({ queryKey: ["privacy-checklist"] })
  }
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Log a personal data breach</CardTitle>
          <CardDescription>
            A breach is any loss, leak or unauthorised access to personal data. You must tell the people affected without delay
            and send the Data Protection Board a detailed report within 72 hours of finding out. Log it as soon as you know.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LogForm onLogged={refresh} />
        </CardContent>
      </Card>
      {q.isLoading && <Skeleton className="h-24 w-full" />}
      {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
      {q.data && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold">Register ({q.data.length})</h2>
          {q.data.length === 0 && <p className="text-sm text-muted-foreground">No incidents logged.</p>}
          <ul className="space-y-3">
            {q.data.map((b) => (
              <BreachRow key={b.id} row={b} onChanged={refresh} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
