import * as React from "react"
import { cn } from "@/lib/utils"

/** A settings block: what it is on the left, the controls on the right. Stacks on narrow screens. */
export function Section({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("grid gap-x-10 gap-y-4 border-t border-border py-6 first:border-t-0 first:pt-0 md:grid-cols-[260px_minmax(0,1fr)]", className)}>
      <div>
        <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-foreground">{title}</h2>
        {description ? <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** One label and value per row, for read-only detail. */
export function Facts({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-card">
      {items.map((i) => (
        <div key={i.label} className="grid grid-cols-[160px_minmax(0,1fr)] gap-4 px-4 py-2.5 text-[13px]">
          <dt className="text-muted-foreground">{i.label}</dt>
          <dd className="min-w-0 text-foreground">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}
