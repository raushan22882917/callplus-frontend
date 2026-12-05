"use client"

/* Aurora background (after Aceternity UI): soft pastel bands that drift slowly behind a section.
   Pure CSS (aceternity.css); still for reduced motion. Tuned for light pages. */

import { cn } from "@/lib/utils"

export function AuroraBackground({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="acet-aurora" />
    </div>
  )
}
