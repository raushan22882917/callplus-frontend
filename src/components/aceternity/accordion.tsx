"use client"

/* An accordion with animated height (in the Aceternity style). Every answer stays in the HTML, so
   search engines read them all: a closed panel is collapsed to height 0 and marked inert. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { Plus } from "lucide-react"
import { cn } from "@/lib/utils"

export type AccordionItem = { q: string; a: string }

export function Accordion({ items, className, idPrefix }: { items: AccordionItem[]; className?: string; idPrefix: string }) {
  const [open, setOpen] = React.useState<number | null>(0)
  const reduced = useReducedMotion()
  return (
    <div className={cn("divide-y divide-[var(--acet-line,#e4e6ec)]", className)}>
      {items.map((item, i) => {
        const on = open === i
        const btn = `${idPrefix}-q-${i}`
        const panel = `${idPrefix}-a-${i}`
        return (
          <div key={item.q} className="py-1">
            <h3>
              <button
                id={btn}
                type="button"
                aria-expanded={on}
                aria-controls={panel}
                onClick={() => setOpen(on ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left text-[16px] font-medium text-[var(--acet-ink,#0e0f13)]"
              >
                {item.q}
                <motion.span
                  animate={{ rotate: on ? 45 : 0 }}
                  transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 22 }}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--acet-line,#e4e6ec)] bg-[var(--acet-card,#fff)]"
                  aria-hidden
                >
                  <Plus className="h-4 w-4" />
                </motion.span>
              </button>
            </h3>
            <motion.div
              id={panel}
              role="region"
              aria-labelledby={btn}
              inert={!on}
              initial={false}
              animate={on ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <p className="max-w-2xl pb-5 pr-12 text-[15px] leading-relaxed text-[var(--acet-muted,#5c6274)]">{item.a}</p>
            </motion.div>
          </div>
        )
      })}
    </div>
  )
}
