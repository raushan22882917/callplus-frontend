"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { apiUpdateCostControls } from "@/lib/api/cost-controls"
import { getApiErrorMessage } from "@/lib/api/client"
import type { CostControls, CostStatus } from "@/lib/types/api"
import { cn } from "@/lib/utils"
import { Panel } from "@/components/insights/bits"
import { parseLimit } from "./format"

const LEVELS = [25, 50, 75, 80, 90, 100]
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

export function LimitsForm({
  initial,
  status,
  canEdit,
}: {
  initial: CostControls
  status: CostStatus | undefined
  canEdit: boolean
}) {
  const qc = useQueryClient()
  const [budget, setBudget] = useState(initial.monthly_budget == null ? "" : String(initial.monthly_budget))
  const [levels, setLevels] = useState<number[]>(initial.alert_thresholds)
  const [emails, setEmails] = useState(initial.alert_emails.join(", "))
  const [pause, setPause] = useState(initial.pause_outbound_at_budget)
  const [daily, setDaily] = useState(initial.daily_outbound_call_cap == null ? "" : String(initial.daily_outbound_call_cap))
  const [concurrent, setConcurrent] = useState(initial.max_concurrent_outbound == null ? "" : String(initial.max_concurrent_outbound))

  const budgetValue = parseLimit(budget)
  const dailyValue = parseLimit(daily)
  const concurrentValue = parseLimit(concurrent)
  const emailList = emails.split(/[,\s]+/).filter(Boolean)

  const errors = {
    budget: budgetValue !== null && (!Number.isFinite(budgetValue) || budgetValue < 0) ? "Enter 0 or more, or leave blank for no limit." : null,
    daily: dailyValue !== null && (!Number.isInteger(dailyValue) || dailyValue < 1) ? "Enter a whole number, 1 or more." : null,
    concurrent: concurrentValue !== null && (!Number.isInteger(concurrentValue) || concurrentValue < 1) ? "Enter a whole number, 1 or more." : null,
    emails: emailList.length > 5 ? "Use at most 5 addresses." : emailList.find((e) => !EMAIL.test(e)) ? "One of these isn't a valid email." : null,
    pause: pause && budgetValue === null ? "Set a monthly budget for this to take effect." : null,
  }
  const invalid = Boolean(errors.budget || errors.daily || errors.concurrent || errors.emails)

  const save = useMutation({
    mutationFn: () =>
      apiUpdateCostControls({
        monthly_budget: budgetValue,
        alert_thresholds: [...levels].sort((a, b) => a - b),
        alert_emails: emailList,
        pause_outbound_at_budget: pause,
        daily_outbound_call_cap: dailyValue,
        max_concurrent_outbound: concurrentValue,
      }),
    onSuccess: () => {
      toast.success("Cost controls saved")
      qc.invalidateQueries({ queryKey: ["cost-controls"] })
      qc.invalidateQueries({ queryKey: ["cost-status"] })
    },
    onError: (err) => toast.error("Couldn't save", { description: getApiErrorMessage(err, "Try again") }),
  })

  const toggleLevel = (level: number) =>
    setLevels((current) => (current.includes(level) ? current.filter((l) => l !== level) : [...current, level]))

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalid) save.mutate()
      }}
    >
      <Panel title="Monthly budget" description="Get warned as spend grows, and optionally stop outbound calls when the money runs out.">
        <fieldset disabled={!canEdit} className="space-y-5">
          <Field
            id="budget"
            label={`Budget${status ? ` (${status.currency})` : ""}`}
            hint="Leave blank for no limit. Resets on the 1st of every month."
          >
            <Input id="budget" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 5000" aria-invalid={Boolean(errors.budget)} className="max-w-xs tabular-nums" />
            {errors.budget && <p role="alert" className="text-xs text-destructive">{errors.budget}</p>}
          </Field>

          <div className="space-y-2">
            <Label className="text-sm">Alert me at</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Alert levels">
              {LEVELS.map((level) => {
                const on = levels.includes(level)
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleLevel(level)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium tabular-nums transition-colors disabled:opacity-50",
                      on ? "border-emerald-600 bg-primary text-white" : "border-border bg-background text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {level}%
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-muted-foreground">Each level alerts once a month, in the app and by email.</p>
          </div>

          <Field id="emails" label="Email these people" hint="Up to 5, separated by commas.">
            <Input id="emails" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="finance@company.com, owner@company.com" aria-invalid={Boolean(errors.emails)} />
            {errors.emails && <p role="alert" className="text-xs text-destructive">{errors.emails}</p>}
          </Field>

          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <Label htmlFor="pause" className="text-sm">
                Pause outbound calls when the budget is used up
              </Label>
              <p className="text-xs text-muted-foreground">
                AI calls, campaigns and click-to-call stop. Inbound calls always keep working. Raise the budget to resume.
              </p>
              {errors.pause && <p className="text-xs text-amber-600">{errors.pause}</p>}
            </div>
            <Switch id="pause" className="shrink-0" checked={pause} onCheckedChange={setPause} aria-label="Pause outbound calls at budget" />
          </div>
        </fieldset>
      </Panel>

      <Panel title="Safety limits" description="Hard caps that stop a runaway campaign, a loop or a leaked key from placing too many calls.">
        <fieldset disabled={!canEdit} className="grid gap-5 sm:grid-cols-2">
          <Field
            id="daily"
            label="Outbound calls per day"
            hint={status ? `${status.outbound_today} placed today. Resets at midnight in your timezone. Blank = no limit.` : "Blank = no limit."}
          >
            <Input id="daily" inputMode="numeric" value={daily} onChange={(e) => setDaily(e.target.value)} placeholder="e.g. 500" aria-invalid={Boolean(errors.daily)} className="tabular-nums" />
            {errors.daily && <p role="alert" className="text-xs text-destructive">{errors.daily}</p>}
          </Field>
          <Field
            id="concurrent"
            label="Outbound calls at the same time"
            hint={status ? `${status.outbound_in_flight} in progress now. Blank = no limit.` : "Blank = no limit."}
          >
            <Input id="concurrent" inputMode="numeric" value={concurrent} onChange={(e) => setConcurrent(e.target.value)} placeholder="e.g. 10" aria-invalid={Boolean(errors.concurrent)} className="tabular-nums" />
            {errors.concurrent && <p role="alert" className="text-xs text-destructive">{errors.concurrent}</p>}
          </Field>
        </fieldset>
      </Panel>

      {canEdit ? (
        <div className="flex justify-end">
          <Button type="submit" disabled={invalid || save.isPending}>
            {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Only people who can manage billing can change these limits.</p>
      )}
    </form>
  )
}
