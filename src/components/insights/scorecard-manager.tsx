"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiCreateScorecard,
  apiDeleteScorecard,
  apiListScorecards,
  apiUpdateScorecard,
  type Scorecard,
  type ScorecardInput,
} from "@/lib/api/insights"
import { useAuthStore } from "@/lib/stores/auth-store"
import { QueryState } from "./bits"

const toLines = (v: string[]) => v.join("\n")
const fromLines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean)

const EMPTY: ScorecardInput = {
  name: "",
  description: "",
  is_default: false,
  greeting_phrases: [],
  introduction_required: true,
  script_phrases: [],
  forbidden_claims: [],
  closing_phrases: [],
  max_silence_seconds: 20,
}

function ScorecardForm({ initial, onClose }: { initial: Scorecard | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ScorecardInput>(initial ? { ...initial } : EMPTY)
  const set = <K extends keyof ScorecardInput>(key: K, value: ScorecardInput[K]) => setForm((f) => ({ ...f, [key]: value }))

  const save = useMutation({
    mutationFn: () => (initial ? apiUpdateScorecard(initial.id, form) : apiCreateScorecard(form)),
    onSuccess: () => {
      toast.success(initial ? "Scorecard updated" : "Scorecard created")
      queryClient.invalidateQueries({ queryKey: ["insights", "scorecards"] })
      onClose()
    },
    onError: (err) => toast.error("Could not save scorecard", { description: getApiErrorMessage(err) }),
  })

  const lines = (label: string, key: "greeting_phrases" | "script_phrases" | "forbidden_claims" | "closing_phrases", help: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`sc-${key}`}>{label}</Label>
      <Textarea id={`sc-${key}`} rows={3} value={toLines(form[key])} onChange={(e) => set(key, fromLines(e.target.value))} />
      <p className="text-xs text-muted-foreground">{help}</p>
    </div>
  )

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate()
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="sc-name">Name</Label>
        <Input id="sc-name" required value={form.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sc-desc">QA notes for the AI reviewer (optional)</Label>
        <Textarea id="sc-desc" rows={2} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
      </div>
      {lines("Greeting phrases", "greeting_phrases", "One per line. Any of them in the agent's first turns counts; blank uses common greetings.")}
      <div className="flex items-center justify-between rounded-lg border p-3">
        <Label htmlFor="sc-intro">Agent must introduce itself</Label>
        <Switch id="sc-intro" checked={form.introduction_required} onCheckedChange={(v) => set("introduction_required", v)} />
      </div>
      {lines("Required script phrases", "script_phrases", "One per line. Each must be said somewhere by the agent.")}
      {lines("Forbidden claims", "forbidden_claims", "One per line. Saying any of these is a critical problem.")}
      {lines("Closing phrases", "closing_phrases", "One per line. Blank uses common closings (thank you, goodbye ...).")}
      <div className="space-y-1.5">
        <Label htmlFor="sc-silence">Flag silences longer than (seconds)</Label>
        <Input id="sc-silence" type="number" min={3} max={300} value={form.max_silence_seconds} onChange={(e) => set("max_silence_seconds", Number(e.target.value) || 20)} />
      </div>
      <div className="flex items-center justify-between rounded-lg border p-3">
        <Label htmlFor="sc-default">Use as the default scorecard for new calls</Label>
        <Switch id="sc-default" checked={form.is_default} onCheckedChange={(v) => set("is_default", v)} />
      </div>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={save.isPending || !form.name.trim()}>{save.isPending ? "Saving..." : "Save scorecard"}</Button>
      </DialogFooter>
    </form>
  )
}

export function ScorecardManager() {
  const queryClient = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("settings.manage"))
  const [editing, setEditing] = useState<Scorecard | null>(null)
  const [open, setOpen] = useState(false)
  const query = useQuery({ queryKey: ["insights", "scorecards"], queryFn: apiListScorecards })
  const remove = useMutation({
    mutationFn: apiDeleteScorecard,
    onSuccess: () => {
      toast.success("Scorecard deleted")
      queryClient.invalidateQueries({ queryKey: ["insights", "scorecards"] })
    },
    onError: (err) => toast.error("Could not delete", { description: getApiErrorMessage(err) }),
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Define what a good call looks like. Calls are scored against the default scorecard when they finish.
        </p>
        {canManage && (
          <Button size="sm" onClick={() => { setEditing(null); setOpen(true) }}>
            <Plus className="mr-1.5 h-4 w-4" /> New scorecard
          </Button>
        )}
      </div>
      <QueryState query={query} isEmpty={(d) => d.length === 0} emptyText="No scorecards yet. Calls are still checked with built-in rules.">
        {(cards) => (
          <ul className="divide-y rounded-lg border">
            {cards.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium">
                    {c.name} {c.is_default && <Badge variant="info">default</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {c.script_phrases.length} script phrases, {c.forbidden_claims.length} forbidden claims, silence limit {c.max_silence_seconds}s
                  </p>
                </div>
                {canManage && (
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => { setEditing(c); setOpen(true) }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={`Delete ${c.name}`} onClick={() => { if (window.confirm(`Delete scorecard "${c.name}"?`)) remove.mutate(c.id) }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit scorecard" : "New scorecard"}</DialogTitle>
            <DialogDescription>Phrases are matched case-insensitively against the agent&apos;s turns.</DialogDescription>
          </DialogHeader>
          {open && <ScorecardForm key={editing?.id ?? "new"} initial={editing} onClose={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
