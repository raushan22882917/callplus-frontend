"use client"

/* Moving border (after Aceternity UI): a bright spot runs round a card's edge. Done with a rotating
   conic gradient behind a 1.5px inset, so it costs nothing in JS. Reduced motion: a still gradient
   border. Styles: aceternity.css. */

import * as React from "react"
import { cn } from "@/lib/utils"

export function MovingBorder({ children, className, innerClassName, duration = 5 }: { children: React.ReactNode; className?: string; innerClassName?: string; duration?: number }) {
  return (
    <div className={cn("acet-moving-border", className)} style={{ "--acet-mb-duration": `${duration}s` } as React.CSSProperties}>
      <span className="acet-moving-border-spin" aria-hidden />
      <div className={cn("acet-moving-border-inner", innerClassName)}>{children}</div>
    </div>
  )
}
