"use client"

/* Lamp (after Aceternity UI): two cones of light open out from a glowing bar when the section scrolls
   into view, lighting the heading beneath. Reduced motion: the lamp is simply on. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

export function LampContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  const grow = (from: string, to: string) =>
    reduced
      ? { initial: false as const, animate: { width: to } }
      : { initial: { opacity: 0.5, width: from }, whileInView: { opacity: 1, width: to }, viewport: { once: true, amount: 0.4 }, transition: { delay: 0.2, duration: 0.9, ease: "easeInOut" as const } }
  return (
    <div className={cn("acet-lamp relative z-0 flex w-full flex-col items-center justify-center overflow-hidden", className)}>
      <div aria-hidden className="relative isolate z-0 flex w-full flex-1 scale-y-125 items-center justify-center">
        <motion.div
          {...grow("8rem", "min(30rem, 46vw)")}
          style={{ backgroundImage: "conic-gradient(from 70deg at center top, var(--acet-lamp, #2bb6ff), transparent, transparent)" }}
          className="absolute inset-auto right-1/2 h-56 overflow-visible"
        >
          <div className="absolute bottom-0 left-0 z-20 h-40 w-full bg-[var(--acet-lamp-bg,#07080b)] [mask-image:linear-gradient(to_top,white,transparent)]" />
          <div className="absolute bottom-0 left-0 z-20 h-full w-40 bg-[var(--acet-lamp-bg,#07080b)] [mask-image:linear-gradient(to_right,white,transparent)]" />
        </motion.div>
        <motion.div
          {...grow("8rem", "min(30rem, 46vw)")}
          style={{ backgroundImage: "conic-gradient(from 290deg at center top, transparent, transparent, var(--acet-lamp, #2bb6ff))" }}
          className="absolute inset-auto left-1/2 h-56"
        >
          <div className="absolute bottom-0 right-0 z-20 h-full w-40 bg-[var(--acet-lamp-bg,#07080b)] [mask-image:linear-gradient(to_left,white,transparent)]" />
          <div className="absolute bottom-0 right-0 z-20 h-40 w-full bg-[var(--acet-lamp-bg,#07080b)] [mask-image:linear-gradient(to_top,white,transparent)]" />
        </motion.div>
        <div className="absolute top-1/2 h-48 w-full translate-y-12 scale-x-150 bg-[var(--acet-lamp-bg,#07080b)] blur-2xl" />
        <div className="absolute top-1/2 z-50 h-48 w-full bg-transparent opacity-10 backdrop-blur-md" />
        <div className="absolute inset-auto z-50 h-36 w-[28rem] max-w-[80vw] -translate-y-1/2 rounded-full bg-[var(--acet-lamp,#2bb6ff)] opacity-50 blur-3xl" />
        <motion.div
          {...grow("8rem", "min(16rem, 40vw)")}
          className="absolute inset-auto z-30 h-36 -translate-y-[6rem] rounded-full bg-[var(--acet-lamp-soft,#7dd3fc)] blur-2xl"
        />
        <motion.div
          {...grow("15rem", "min(30rem, 80vw)")}
          className="absolute inset-auto z-50 h-0.5 -translate-y-[7rem] bg-[var(--acet-lamp-soft,#7dd3fc)]"
        />
        <div className="absolute inset-auto z-40 h-44 w-full -translate-y-[12.5rem] bg-[var(--acet-lamp-bg,#07080b)]" />
      </div>
      <div className="relative z-50 flex -translate-y-36 flex-col items-center px-5">{children}</div>
    </div>
  )
}
