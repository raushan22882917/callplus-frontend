"use client"

/* Infinite moving cards (after Aceternity UI): a row that drifts sideways forever and pauses on
   hover or focus. It is pure CSS (a duplicated list translated by -50%), so it costs no JS per frame.
   With reduced motion the row stops and becomes a wrapped list instead. Styles: aceternity.css. */

import * as React from "react"
import { cn } from "@/lib/utils"

export function InfiniteMovingCards<T>({
  items,
  render,
  getKey,
  direction = "left",
  speed = "normal",
  pauseOnHover = true,
  className,
  label,
}: {
  items: T[]
  render: (item: T) => React.ReactNode
  getKey: (item: T) => string
  direction?: "left" | "right"
  speed?: "fast" | "normal" | "slow"
  pauseOnHover?: boolean
  className?: string
  /** Read out once for the list; the duplicate copy is hidden from assistive tech. */
  label: string
}) {
  const duration = speed === "fast" ? "25s" : speed === "slow" ? "80s" : "45s"
  return (
    <div
      className={cn("acet-marquee", pauseOnHover && "acet-marquee-pause", className)}
      style={{ "--acet-marquee-duration": duration, "--acet-marquee-direction": direction === "left" ? "normal" : "reverse" } as React.CSSProperties}
    >
      <ul className="acet-marquee-track" aria-label={label}>
        {items.map((item) => (
          <li key={getKey(item)} className="shrink-0">
            {render(item)}
          </li>
        ))}
        {items.map((item) => (
          <li key={`dup-${getKey(item)}`} className="acet-marquee-dup shrink-0" aria-hidden>
            {render(item)}
          </li>
        ))}
      </ul>
    </div>
  )
}
