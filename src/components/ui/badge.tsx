import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium leading-4 transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-stone-700",
        destructive: "border-red-200 bg-red-50 text-red-700",
        outline: "border-border text-stone-600",
        success: "border-emerald-200 bg-emerald-50 text-emerald-800",
        warning: "border-amber-200 bg-amber-50 text-amber-800",
        info: "border-sky-200 bg-sky-50 text-sky-800",
        purple: "border-border bg-secondary text-stone-700",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export type StatusTone = "good" | "warn" | "bad" | "info" | "neutral"

const GOOD = ["active", "completed", "paid", "resolved", "connected", "online", "sent", "delivered", "booked", "approved", "verified", "enabled", "success"]
const INFO = ["pending", "ringing", "queued", "in_progress", "running", "scheduled", "trial", "open", "live", "processing", "sending"]
const WARN = ["draft", "paused", "waiting", "hold", "on_hold", "review", "needs_review"]
const BAD = ["failed", "cancelled", "closed", "disabled", "error", "no_answer", "suspended", "past_due", "rejected", "blocked", "expired", "bounced"]

export function statusTone(status?: string | null): StatusTone {
  const s = (status ?? "").toLowerCase()
  if (GOOD.includes(s)) return "good"
  if (INFO.includes(s)) return "info"
  if (WARN.includes(s)) return "warn"
  if (BAD.includes(s)) return "bad"
  return "neutral"
}

const DOT: Record<StatusTone, string> = {
  good: "bg-emerald-500",
  info: "bg-sky-500",
  warn: "bg-amber-500",
  bad: "bg-red-500",
  neutral: "bg-stone-400",
}

/** A coloured dot and a plain word: quieter than a filled pill, and still readable at a glance. */
export function StatusDot({ status, label, className }: { status?: string | null; label?: string; className?: string }) {
  if (!status) return null
  const tone = statusTone(status)
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] text-stone-700", className)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", DOT[tone], tone === "info" && ["in_progress", "live", "running", "ringing"].includes(status.toLowerCase()) && "animate-pulse")} />
      <span className="capitalize">{label ?? status.replace(/_/g, " ")}</span>
    </span>
  )
}

/** Kept under its old name so every page that shows a status picks up the new look. */
export function StatusBadge({ status }: { status?: string | null }) {
  return <StatusDot status={status} />
}

export { Badge, badgeVariants }
