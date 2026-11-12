import * as React from "react"
import { Inbox, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { EmptyArt, type EmptyKind } from "@/components/art/scenes"

/** What a list shows before it has anything in it: say what goes here and offer the one next step. */
export function EmptyState({
  title,
  description,
  action,
  art,
  className,
}: {
  art?: EmptyKind
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("rounded-lg border border-dashed border-input px-6 py-12 text-center", className)}>
      <EmptyArt kind={art} className="mx-auto mb-3 h-24 w-auto" />
      <p className="text-[14px] font-medium text-foreground">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}

/**
 * An empty list inside a card or table: a quiet icon, what goes here, and an optional next step.
 * Use EmptyState when the list is the whole page; use this when something else frames it.
 */
export function EmptyNotice({
  title,
  hint,
  icon: Icon = Inbox,
  action,
  className,
}: {
  title: string
  hint?: React.ReactNode
  icon?: LucideIcon
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-foreground/[0.05] text-stone-500">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden />
      </span>
      <p className="text-[14px] font-medium text-foreground">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">{hint}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}
