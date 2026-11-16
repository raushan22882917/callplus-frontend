import * as React from "react"
import { cn } from "@/lib/utils"

export interface Stat {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ElementType
}

/** A few headline numbers in one flat strip. One bordered box with dividers instead of four separate cards. */
export function StatStrip({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <dl className={cn("mb-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-4", className)}>
      {items.map((s, i) => {
        const Icon = s.icon
        return (
          <div key={s.label} className={cn("px-4 py-4", i > 0 && "border-l border-border", i >= 2 && "max-sm:border-t", i === 2 && "max-sm:border-l-0")}>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[12px] font-medium text-muted-foreground">{s.label}</dt>
              {Icon ? (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary" aria-hidden>
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                </span>
              ) : null}
            </div>
            <dd className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">{s.value}</dd>
            {s.hint ? <p className="mt-2 max-w-[28ch] text-pretty text-[12px] leading-snug text-stone-400">{s.hint}</p> : <span className="mt-2 block h-[1.05rem]" aria-hidden />}
          </div>
        )
      })}
    </dl>
  )
}
