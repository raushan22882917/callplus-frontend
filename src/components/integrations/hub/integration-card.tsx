import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { AlertTriangle, CheckCircle2, CircleDashed, HelpCircle, Loader2, Lock, Package } from "lucide-react"
import type { HealthResult } from "@/lib/api/connection-health"
import { STATUS_LABEL, type HubStatus } from "@/lib/integrations-hub"
import { trackPointer } from "@/components/aceternity"
import { cn } from "@/lib/utils"

/** The coloured square with the service's icon. The tint classes follow the theme (see globals.css). */
export function BrandTile({ icon: Icon, tint, className }: { icon: LucideIcon; tint: string; className?: string }) {
  return (
    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", tint, className)} aria-hidden>
      <Icon className="h-5 w-5" strokeWidth={1.8} />
    </span>
  )
}

const PILL: Record<HubStatus, { cls: string; Icon: LucideIcon }> = {
  connected: { cls: "bg-emerald-100 text-emerald-700", Icon: CheckCircle2 },
  attention: { cls: "bg-amber-100 text-amber-800", Icon: AlertTriangle },
  unverified: { cls: "bg-amber-100 text-amber-800", Icon: HelpCircle },
  checking: { cls: "bg-foreground/[0.06] text-stone-600", Icon: Loader2 },
  included: { cls: "bg-sky-100 text-sky-700", Icon: Package },
  available: { cls: "bg-foreground/[0.06] text-stone-600", Icon: CircleDashed },
  unavailable: { cls: "bg-foreground/[0.06] text-stone-500", Icon: Lock },
}

export function StatusPill({ status, label }: { status: HubStatus; label?: string }) {
  const { cls, Icon } = PILL[status]
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium", cls)}>
      <Icon className={cn("h-3 w-3", status === "checking" && "animate-spin")} aria-hidden /> {label ?? STATUS_LABEL[status]}
    </span>
  )
}

/**
 * One integration, drawn the same way whatever it connects with: a key, a sign-in or a link.
 * `children` is the body (what it does, who is connected), `actions` the buttons.
 */
export function IntegrationCard({
  id,
  icon,
  tint,
  name,
  tag,
  status,
  statusLabel,
  children,
  actions,
  note,
  verification,
}: {
  id: string
  icon: LucideIcon
  tint: string
  name: string
  tag: string
  status: HubStatus
  statusLabel?: string
  children?: ReactNode
  actions?: ReactNode
  /** A small line under the buttons, e.g. "You pay Sarvam directly". */
  note?: ReactNode
  /** What the provider said when we last asked, shown under the description. */
  verification?: HealthResult
}) {
  return (
    <article
      id={`int-${id}`}
      aria-label={name}
      data-status={status}
      onPointerMove={trackPointer}
      className={cn(
        "acet-glow group flex scroll-mt-24 flex-col rounded-2xl border bg-card p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--card-hover-border)] hover:shadow-[var(--shadow-card-hover)]",
        status === "attention" ? "border-amber-300/70" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandTile icon={icon} tint={tint} />
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground">{name}</h3>
            <p className="line-clamp-2 text-[12px] leading-snug text-muted-foreground">{tag}</p>
          </div>
        </div>
        <StatusPill status={status} label={statusLabel} />
      </div>
      <div className="mt-4 flex-1 space-y-3 text-[13px] leading-relaxed text-stone-600">
        {children}
        <Verification status={status} result={verification} />
      </div>
      {actions ? <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">{actions}</div> : null}
      {note ? <p className="mt-3 text-[11.5px] text-muted-foreground">{note}</p> : null}
    </article>
  )
}

/** Says what was checked and when, or why it could not be. Stays quiet for things that are not connected. */
export function Verification({ status, result }: { status: HubStatus; result?: HealthResult }) {
  if (!result || status === "available" || status === "unavailable" || status === "checking") return null
  const ago = timeAgo(result.checked_at)
  if (status === "connected") {
    return <p className="text-[12px] text-emerald-700" data-testid="verification">Verified with the provider {ago}.</p>
  }
  return (
    <p className={cn("text-[12px]", status === "attention" ? "text-red-700" : "text-amber-800")} role={status === "attention" ? "alert" : undefined} data-testid="verification">
      {result.message} <span className="opacity-70">(checked {ago})</span>
    </p>
  )
}

export function timeAgo(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (seconds < 45) return "just now"
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  return hours < 24 ? `${hours} h ago` : `${Math.round(hours / 24)} d ago`
}

export function FeatureChips({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="What you get">
      {items.map((item) => (
        <li key={item} className="rounded-full bg-foreground/[0.05] px-2.5 py-0.5 text-[11.5px] text-stone-600">
          {item}
        </li>
      ))}
    </ul>
  )
}
