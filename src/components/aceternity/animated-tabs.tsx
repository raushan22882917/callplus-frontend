"use client"

/* Animated tabs (after Aceternity UI): the highlight slides from the old tab to the new one. A real
   tablist: arrow keys move between tabs, and only the selected tab is in the tab order. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

export function AnimatedTabs({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
  className,
}: {
  tabs: string[]
  value: string
  onChange: (tab: string) => void
  label: string
  /** Tabs get ids `${idPrefix}-tab-${i}` and point at panel `${idPrefix}-panel`. */
  idPrefix: string
  className?: string
}) {
  const reduced = useReducedMotion()
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + tabs.length) % tabs.length
    onChange(tabs[next])
    refs.current[next]?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className={cn("flex flex-wrap justify-center gap-1", className)}>
      {tabs.map((t, i) => {
        const on = t === value
        return (
          <button
            key={t}
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`${idPrefix}-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "relative rounded-full px-4 py-2 text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--acet-brand,#2b84ff)]",
              on ? "text-white" : "text-[var(--acet-muted,#6b7080)] hover:text-[var(--acet-ink,#0e0f13)]"
            )}
          >
            {on && (
              <motion.span
                layoutId={`${idPrefix}-pill`}
                transition={reduced ? { duration: 0 } : { type: "spring", bounce: 0.25, duration: 0.5 }}
                className="absolute inset-0 rounded-full bg-[var(--acet-ink,#0e0f13)] shadow-[0_6px_20px_-8px_rgba(0,0,0,0.5)]"
                aria-hidden
              />
            )}
            <span className={cn("relative", on && "text-[var(--acet-paper,#fff)]")}>{t}</span>
          </button>
        )
      })}
    </div>
  )
}
