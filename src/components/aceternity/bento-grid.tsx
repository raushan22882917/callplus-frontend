"use client"

/* Bento grid (after Aceternity UI), with a pointer spotlight on each tile (Aceternity's card
   spotlight). The spotlight position is written to CSS variables, so moving the mouse never
   re-renders React. Styles: aceternity.css. */

import * as React from "react"
import { cn } from "@/lib/utils"

export function BentoGrid({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto grid grid-cols-1 gap-4 md:auto-rows-[18rem] md:grid-cols-3", className)}>{children}</div>
}

export function BentoGridItem({
  className,
  title,
  description,
  header,
  icon,
}: {
  className?: string
  title: React.ReactNode
  description?: React.ReactNode
  header?: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <SpotlightTile className={cn("group/bento flex flex-col justify-between gap-4 p-5", className)}>
      {header ? <div className="relative min-h-[7rem] flex-1 overflow-hidden rounded-xl">{header}</div> : null}
      <div className="transition duration-300 group-hover/bento:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/bento:translate-x-0">
        {icon}
        <h3 className="mt-2 text-[15px] font-semibold text-[var(--acet-ink,#0e0f13)]">{title}</h3>
        {description ? <p className="mt-1 text-[13.5px] leading-snug text-[var(--acet-muted,#6b7080)]">{description}</p> : null}
      </div>
    </SpotlightTile>
  )
}

/** A card that lights up under the pointer. */
export function SpotlightTile({ className, children, as: Tag = "div" }: { className?: string; children: React.ReactNode; as?: "div" | "article" | "li" }) {
  const ref = React.useRef<HTMLElement>(null)
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== "mouse") return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--acet-x", `${e.clientX - r.left}px`)
    el.style.setProperty("--acet-y", `${e.clientY - r.top}px`)
  }
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- polymorphic ref
    <Tag ref={ref as any} onPointerMove={move} className={cn("acet-tile", className)}>
      {children}
    </Tag>
  )
}
