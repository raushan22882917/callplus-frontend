"use client"

/* 3D card effect (after Aceternity UI): the card tilts toward the pointer and its layers
   (CardItem translateZ) float at different depths. Mouse only; touch and reduced motion stay flat.
   The tilt is written to CSS variables, so moving the mouse never re-renders React. */

import * as React from "react"
import { useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

export function CardContainer({ children, className, containerClassName }: { children: React.ReactNode; className?: string; containerClassName?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || reduced || e.pointerType !== "mouse") return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    el.style.setProperty("--acet-rx", `${-y * 14}deg`)
    el.style.setProperty("--acet-ry", `${x * 16}deg`)
    el.dataset.hover = "on"
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty("--acet-rx", "0deg")
    el.style.setProperty("--acet-ry", "0deg")
    delete el.dataset.hover
  }
  return (
    <div className={cn("[perspective:1000px]", containerClassName)}>
      <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn("acet-card3d", className)}>
        {children}
      </div>
    </div>
  )
}

/** A layer inside a CardContainer that lifts toward the viewer by `depth` px while hovered. */
export function CardItem({ depth = 40, className, children }: { depth?: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("acet-card3d-item", className)} style={{ "--acet-z": `${depth}px` } as React.CSSProperties}>
      {children}
    </div>
  )
}
