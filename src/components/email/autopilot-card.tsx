"use client"

import * as React from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Bot, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { apiGetAutopilot, apiRunAutopilot, apiSaveAutopilot, WEEKDAYS } from "@/lib/api/email-studio"
import type { Autopilot } from "@/lib/api/email-studio"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import { cn } from "@/lib/utils"

const IDEAS = [
  "A short weekly tip, and a reminder to book",
  "Tell customers about this week's offer without inventing a price",
  "Check in with customers who have not visited in a while",
]

const MODES: { value: Autopilot["mode"]; title: string; detail: string }[] = [
  { value: "review", title: "I approve each one", detail: "The AI writes it and picks the time. You press Start." },
  { value: "send", title: "Send it for me", detail: "Scheduled by itself when the check scores 70 or more. Weaker drafts wait for you." },
]

function AutopilotForm({ initial, canManage }: { initial: Autopilot; canManage: boolean }) {
  const queryClient = useQueryClient()
  const [enabled, setEnabled] = React.useState(initial.enabled)
  const [goal, setGoal] = React.useState(initial.goal)
  const [mode, setMode] = React.useState<Autopilot["mode"]>(initial.mode)
  const [day, setDay] = React.useState(initial.day)
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["email-autopilot"] })
    void queryClient.invalidateQueries({ queryKey: ["email-overview"] })
    void queryClient.invalidateQueries({ queryKey: ["campaigns"] })
  }
  const save = useMutation({
    mutationFn: () => apiSaveAutopilot({ enabled, goal, mode, day }),
    onSuccess: () => {
      toast.success(enabled ? "Autopilot is on" : "Autopilot is off")
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not save", { description: getApiErrorMessage(err, "Please try again.") }),
  })
  const run = useMutation({
    mutationFn: apiRunAutopilot,
    onSuccess: (result) => {
      if (result.status === "skipped") toast.info("Nothing was drafted", { description: result.reason ?? undefined })
      else toast.success("This week's email is drafted", { description: result.reason ?? undefined })
      refresh()
    },
    onError: (err: ApiErrorLike) => toast.error("Could not draft it", { description: getApiErrorMessage(err, "Please try again.") }),
  })
  const dirty = enabled !== initial.enabled || goal !== initial.goal || mode !== initial.mode || day !== initial.day

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate()
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label htmlFor="autopilot-enabled" className="text-[14px] font-medium text-foreground">Weekly autopilot</Label>
          <p className="mt-0.5 max-w-prose text-[13px] text-muted-foreground">Once a week the AI writes an email about your goal, picks the time your readers are most likely to open it, and lines up everyone who can be emailed.</p>
        </div>
        <Switch id="autopilot-enabled" checked={enabled} onCheckedChange={setEnabled} disabled={!canManage} aria-label="Weekly autopilot" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="autopilot-goal">What should it email about?</Label>
        <Textarea id="autopilot-goal" value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} maxLength={1000} disabled={!canManage} placeholder="Example: a short weekly tip, and a reminder to book" />
        <div className="flex flex-wrap gap-1.5">
          {IDEAS.map((idea) => (
            <button key={idea} type="button" disabled={!canManage} onClick={() => setGoal(idea)} className="rounded-full border border-border px-2.5 py-1 text-[11.5px] text-muted-foreground hover:border-primary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:opacity-50">
              {idea}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="space-y-2" disabled={!canManage}>
        <legend className="text-[13px] font-medium text-foreground">Who decides when it goes out?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MODES.map((option) => (
            <label key={option.value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/70", mode === option.value ? "border-primary bg-primary/10" : "border-border hover:bg-foreground/[0.04]")}>
              <input type="radio" name="autopilot-mode" value={option.value} checked={mode === option.value} onChange={() => setMode(option.value)} className="mt-1 accent-[var(--primary)]" />
              <span>
                <span className="block text-[13.5px] font-medium text-foreground">{option.title}</span>
                <span className="block text-[12.5px] leading-snug text-muted-foreground">{option.detail}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5 sm:max-w-xs">
        <Label htmlFor="autopilot-day">Draft it on</Label>
        <select id="autopilot-day" value={day} onChange={(e) => setDay(Number(e.target.value))} disabled={!canManage} className="h-9 w-full rounded-xl border border-input bg-card px-3 text-[13px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/60 disabled:opacity-50">
          {WEEKDAYS.map((name, index) => (
            <option key={name} value={index}>{name}</option>
          ))}
        </select>
        <p className="text-[12px] text-muted-foreground">From 08:00 in your workspace time zone.</p>
      </div>

      {initial.ready && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-[13px] text-amber-900 dark:text-amber-200">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{initial.ready} The autopilot waits until this is done.</span>
        </p>
      )}

      {initial.last_run_note && (
        <p className="rounded-xl border border-border bg-background px-3 py-2.5 text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground">Last run: </span>{initial.last_run_note}
          {initial.last_campaign_id && <> <Link href={`/campaigns/${initial.last_campaign_id}`} className="font-medium text-primary hover:underline">Open it</Link></>}
        </p>
      )}

      {canManage && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={save.isPending || !dirty}>
            {save.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
            Save
          </Button>
          <Button type="button" variant="outline" disabled={run.isPending || dirty || !initial.goal.trim()} onClick={() => run.mutate()} title={dirty ? "Save your changes first" : undefined}>
            {run.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Bot className="mr-1.5 h-3.5 w-3.5" aria-hidden />}
            Draft this week&apos;s email now
          </Button>
          <span className="text-[12px] text-muted-foreground">A manual draft is always left for you to review.</span>
        </div>
      )}
    </form>
  )
}

export function AutopilotCard({ canManage }: { canManage: boolean }) {
  const query = useQuery({ queryKey: ["email-autopilot"], queryFn: apiGetAutopilot })
  return (
    <section className="rounded-2xl border border-border bg-card p-5" aria-label="Weekly autopilot">
      {query.isLoading ? (
        <p className="text-[13px] text-muted-foreground">Loading the autopilot…</p>
      ) : query.isError || !query.data ? (
        <p className="text-[13px] text-muted-foreground">The autopilot could not be loaded.</p>
      ) : (
        <AutopilotForm key={JSON.stringify([query.data.enabled, query.data.goal, query.data.mode, query.data.day])} initial={query.data} canManage={canManage} />
      )}
    </section>
  )
}

/** The autopilot on the overview: whether it is on, what it last did, and a way into the full settings. */
export function AutopilotSummary() {
  const query = useQuery({ queryKey: ["email-autopilot"], queryFn: apiGetAutopilot })
  const data = query.data
  return (
    <section className="rounded-2xl border border-border bg-card p-4" aria-label="Autopilot">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary" aria-hidden><Bot className="h-4 w-4" strokeWidth={1.8} /></span>
          <h2 className="text-[14px] font-medium text-foreground">Autopilot</h2>
        </div>
        {data && (
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", data.enabled ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-foreground/[0.07] text-muted-foreground")}>
            {data.enabled ? "On" : "Off"}
          </span>
        )}
      </div>
      {query.isLoading ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Loading…</p>
      ) : query.isError || !data ? (
        <p className="mt-3 text-[13px] text-muted-foreground">The autopilot could not be loaded.</p>
      ) : data.enabled ? (
        <>
          <p className="mt-3 text-[13px] leading-snug text-foreground">Every {WEEKDAYS[data.day]}: <span className="text-muted-foreground">{data.goal}</span></p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">{data.mode === "send" ? "Sends by itself when the check passes." : "Leaves a draft for you to approve."}{data.last_run_note ? ` Last run: ${data.last_run_note}` : ""}</p>
        </>
      ) : (
        <p className="mt-3 text-[13px] leading-snug text-muted-foreground">Let the AI write a weekly email and pick the best time to send it. You stay in control of what goes out.</p>
      )}
      <Link href="/email/autopilot" className="mt-3 inline-block text-[13px] font-medium text-primary hover:underline">{data?.enabled ? "Manage autopilot" : "Set up autopilot"}</Link>
    </section>
  )
}
