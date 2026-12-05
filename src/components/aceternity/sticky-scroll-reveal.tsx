"use client"

/* Sticky scroll reveal (after Aceternity UI), driven by the page's own scroll rather than an inner
   scrolling box: the steps scroll by on the left while the panel on the right sticks and swaps to
   the step in view. Below md, each step shows its panel inline, with no sticking. */

import * as React from "react"
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react"
import { cn } from "@/lib/utils"

export type StickyItem = { title: string; description: string; content: React.ReactNode }

export function StickyScroll({ content, className }: { content: StickyItem[]; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [active, setActive] = React.useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start center", "end center"] })
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(content.length - 1, Math.max(0, Math.floor(v * content.length))))
  })

  return (
    <div ref={ref} className={cn("relative grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14", className)}>
      <ol className="relative">
        {content.map((item, i) => (
          <li key={item.title} className="relative pb-14 pl-10 md:flex md:min-h-[62vh] md:flex-col md:justify-center md:pb-0">
            <span
              aria-hidden
              className={cn(
                "absolute left-0 top-0.5 grid h-7 w-7 place-items-center rounded-full border text-[12px] font-semibold tabular-nums transition-colors duration-300 md:top-auto",
                i <= active ? "border-[var(--acet-brand,#2b84ff)] bg-[var(--acet-brand,#2b84ff)] text-white" : "border-[var(--acet-line,#e4e6ec)] text-[var(--acet-muted,#6b7080)]"
              )}
            >
              {i + 1}
            </span>
            <motion.div animate={{ opacity: reduced || i === active ? 1 : 0.35 }} transition={{ duration: 0.3 }} className="max-md:!opacity-100">
              <h3 className="text-[clamp(1.4rem,2.6vw,2rem)] font-semibold leading-tight tracking-[-0.03em] text-[var(--acet-ink,#0e0f13)]">{item.title}</h3>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[var(--acet-muted,#6b7080)]">{item.description}</p>
            </motion.div>
            <div className="mt-6 md:hidden">{item.content}</div>
          </li>
        ))}
        {/* The line the numbered dots sit on, filling as the visitor scrolls. */}
        <span aria-hidden className="absolute bottom-14 left-[13px] top-8 w-px bg-[var(--acet-line,#e4e6ec)] md:bottom-[31vh] md:top-[31vh]">
          <motion.span className="absolute inset-0 origin-top bg-[var(--acet-brand,#2b84ff)]" style={{ scaleY: reduced ? 1 : scrollYProgress }} />
        </span>
      </ol>
      <div className="hidden md:block">
        <div className="sticky top-[calc(50vh-200px)] h-[400px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              className="absolute inset-0"
              initial={reduced ? false : { opacity: 0, y: 24, rotateX: 6 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -24, rotateX: -6 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {content[active].content}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
