"use client"

/* Background beams (after Aceternity UI): thin curved lines with light travelling along them.
   Decorative only; nothing moves with reduced motion. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

const PATHS = Array.from({ length: 14 }, (_, i) => {
  const o = i * 28
  return `M${-380 + o} ${-189 - i * 8}C${-380 + o} ${-189 - i * 8} ${-312 + o} ${216 - i * 8} ${152 + o} ${343 - i * 8}C${616 + o} ${470 - i * 8} ${684 + o} ${875 - i * 8} ${684 + o} ${875 - i * 8}`
})

export function BackgroundBeams({ className }: { className?: string }) {
  const reduced = useReducedMotion()
  const id = React.useId().replace(/:/g, "")
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]", className)}>
      <svg className="absolute h-full w-full" viewBox="0 0 696 316" fill="none" preserveAspectRatio="xMidYMid slice">
        {PATHS.map((d, i) => (
          <path key={`base-${i}`} d={d} stroke="var(--acet-beam-base, rgba(100,116,139,0.14))" strokeWidth="0.5" />
        ))}
        {!reduced &&
          PATHS.map((d, i) => (
            <motion.path key={`beam-${i}`} d={d} stroke={`url(#${id}-g${i})`} strokeWidth="0.8" strokeLinecap="round" />
          ))}
        <defs>
          {PATHS.map((_, i) => (
            <motion.linearGradient
              key={i}
              id={`${id}-g${i}`}
              gradientUnits="userSpaceOnUse"
              initial={{ x1: "0%", x2: "0%", y1: "0%", y2: "0%" }}
              animate={{ x1: ["0%", "100%"], x2: ["0%", "95%"], y1: ["0%", "100%"], y2: ["0%", `${93 + (i % 5)}%`] }}
              transition={{ duration: 8 + (i % 6) * 1.7, ease: "easeInOut", repeat: Infinity, delay: (i * 0.9) % 7 }}
            >
              <stop stopColor="#18CCFC" stopOpacity="0" />
              <stop stopColor="#18CCFC" />
              <stop offset="32.5%" stopColor="#2b84ff" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </motion.linearGradient>
          ))}
        </defs>
      </svg>
    </div>
  )
}
