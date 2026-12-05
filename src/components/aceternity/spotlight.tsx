"use client"

/* Spotlight (after Aceternity UI): a soft cone of light that sweeps in from a corner once, then
   rests. With reduced motion it is simply there. */

import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

export function Spotlight({ className, fill = "white" }: { className?: string; /** Any CSS colour, including var(--x). */ fill?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.svg
      aria-hidden
      className={cn("pointer-events-none absolute z-0 h-[169%] w-[138%] lg:w-[84%]", className)}
      viewBox="0 0 3787 2842"
      fill="none"
      initial={reduced ? false : { opacity: 0, x: "-30%", y: "-25%" }}
      animate={{ opacity: 1, x: "-50%", y: "-40%" }}
      transition={{ duration: 2, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <g filter="url(#acet-spotlight-blur)">
        <ellipse cx="1924.71" cy="273.501" rx="1924.71" ry="273.501" transform="matrix(-0.822377 -0.568943 -0.568943 0.822377 3631.88 2291.09)" style={{ fill }} fillOpacity="0.21" />
      </g>
      <defs>
        <filter id="acet-spotlight-blur" x="0.860352" y="0.838989" width="3785.16" height="2840.26" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feGaussianBlur stdDeviation="151" result="effect1_foregroundBlur" />
        </filter>
      </defs>
    </motion.svg>
  )
}

/** A faint grid that fades out towards the edges, for behind a hero. */
export function GridBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--acet-grid, rgba(14,15,19,0.06)) 1px, transparent 1px), linear-gradient(to bottom, var(--acet-grid, rgba(14,15,19,0.06)) 1px, transparent 1px)",
        backgroundSize: "56px 56px",
        maskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 40%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 30%, #000 40%, transparent 100%)",
      }}
    />
  )
}
