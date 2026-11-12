"use client"

import * as React from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { BestTimeChoices } from "@/components/email/best-time"
import { ScoreRing } from "@/components/email/score-ring"
import { apiCheckEmail, apiGetSendTimes, apiSuggestSubjects, toLocalInput } from "@/lib/api/email-studio"
import type { CheckIssue } from "@/lib/api/email-studio"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"
import { cn } from "@/lib/utils"

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}

export function formatSlot(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
}

const ISSUE_ICON: Record<CheckIssue["level"], React.ElementType> = { bad: XCircle, warn: AlertTriangle, tip: Info }
const ISSUE_TONE: Record<CheckIssue["level"], string> = {
  bad: "text-red-600 dark:text-red-400",
  warn: "text-amber-700 dark:text-amber-400",
  tip: "text-muted-foreground",
}

/**
 * Three AI helpers around a draft email: a deliverability check that updates as you type, subject-line
 * variants that are each scored, and the best times to send. Nothing here sends anything.
 */
export function EmailAssistant({
  subject,
  body,
  onSubject,
  scheduledAt,
  onSchedule,
  className,
}: {
  subject: string
  body: string
  onSubject: (subject: string) => void
  /** The current "send at" value in datetime-local form, if any. */
  scheduledAt?: string
  onSchedule?: (localValue: string, atIso: string) => void
  className?: string
}) {
  const typed = useDebounced({ subject, body }, 600)
  const hasText = Boolean(typed.subject.trim() || typed.body.trim())
  const check = useQuery({
    queryKey: ["email-check", typed.subject, typed.body],
    queryFn: () => apiCheckEmail(typed),
    enabled: hasText,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  })
  const times = useQuery({ queryKey: ["email-send-times"], queryFn: apiGetSendTimes, staleTime: 5 * 60_000 })
  const subjects = useMutation({
    mutationFn: () => apiSuggestSubjects({ subject, body }),
    onError: (err: ApiErrorLike) => toast.error("Could not suggest subject lines", { description: getApiErrorMessage(err, "Please try again.") }),
  })
  const picked = scheduledAt && times.data ? times.data.slots.find((slot) => toLocalInput(slot.at) === scheduledAt)?.at : null
  const result = check.data

  return (
    <section className={cn("space-y-4 rounded-2xl border border-border bg-card p-4", className)} aria-label="AI email assistant">
      <header className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary" aria-hidden><Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} /></span>
        <h3 className="text-[14px] font-medium text-foreground">AI assistant</h3>
      </header>

      <div>
        <p className="mb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Will it land?</p>
        {!hasText ? (
          <p className="text-[13px] text-muted-foreground">Write a subject and message and the check runs by itself.</p>
        ) : !result ? (
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><Spinner className="h-3.5 w-3.5 animate-spin" /> Checking…</p>
        ) : (
          <div className="flex items-start gap-4">
            <ScoreRing score={result.score} label={result.label} />
            <div className="min-w-0 flex-1" aria-live="polite">
              {result.issues.length === 0 ? (
                <p className="flex items-center gap-1.5 text-[13px] text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-4 w-4" aria-hidden /> Nothing to fix. This looks safe to send.</p>
              ) : (
                <ul className="space-y-1.5">
                  {result.issues.map((issue) => {
                    const Icon = ISSUE_ICON[issue.level]
                    return (
                      <li key={issue.text} className="flex items-start gap-1.5 text-[12.5px] leading-snug text-foreground">
                        <Icon className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", ISSUE_TONE[issue.level])} aria-hidden />
                        <span><span className="sr-only">{issue.level === "bad" ? "Problem: " : issue.level === "warn" ? "Warning: " : "Tip: "}</span>{issue.text}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Subject lines</p>
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" disabled={subjects.isPending || !body.trim()} onClick={() => subjects.mutate()}>
            {subjects.isPending ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden />}
            {subjects.data ? "Suggest more" : "Suggest with AI"}
          </Button>
        </div>
        {!subjects.data ? (
          <p className="text-[13px] text-muted-foreground">{body.trim() ? "Get five different angles, each one scored." : "Write the message first."}</p>
        ) : (
          <ul className="space-y-1.5">
            {subjects.data.map((variant) => (
              <li key={variant.subject}>
                <button
                  type="button"
                  onClick={() => onSubject(variant.subject)}
                  aria-label={`Use subject: ${variant.subject}`}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
                    variant.subject === subject ? "border-primary bg-primary/10" : "border-border",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-foreground">{variant.subject}</span>
                    <span className="block text-[11.5px] text-muted-foreground">{variant.angle}</span>
                  </span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums", variant.label === "good" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : variant.label === "fair" ? "bg-amber-500/15 text-amber-700 dark:text-amber-400" : "bg-red-500/15 text-red-700 dark:text-red-400")}>{variant.score}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {onSchedule && (
        <div>
          <p className="mb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Best time to send</p>
          {times.isLoading ? (
            <p className="text-[13px] text-muted-foreground">Finding the best times…</p>
          ) : times.isError || !times.data || times.data.slots.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">Suggested times could not be loaded. You can still pick a time yourself.</p>
          ) : (
            <>
              <BestTimeChoices slots={times.data.slots} value={picked} onPick={(slot) => onSchedule(toLocalInput(slot.at), slot.at)} formatAt={formatSlot} />
              <p className="mt-2 text-[12px] text-muted-foreground">
                {times.data.slots[0].reason} Times shown in your device&apos;s time zone.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
