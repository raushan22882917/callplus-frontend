"use client"

/* Container scroll animation (after Aceternity UI): a product screen tilted back in 3D that lies flat
   as the visitor scrolls it into view. Reduced motion: it starts flat. */

import * as React from "react"
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import { cn } from "@/lib/utils"

export function ContainerScroll({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] })
  const rotate = useTransform(scrollYProgress, [0, 1], [24, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1])
  const y = useTransform(scrollYProgress, [0, 1], [40, 0])
  return (
    <div ref={ref} className={cn("relative [perspective:1200px]", className)}>
      <motion.div
        style={reduced ? undefined : { rotateX: rotate, scale, y }}
        className="mx-auto w-full origin-top rounded-[28px] border border-[var(--acet-line,#e4e6ec)] bg-[var(--acet-frame,#1c1f26)] p-2 shadow-[0_0_#0000004d,0_9px_20px_#0000004a,0_37px_37px_#00000042,0_84px_50px_#00000026,0_149px_60px_#0000000a] sm:p-3"
      >
        <div className="h-full w-full overflow-hidden rounded-[20px] bg-[var(--acet-card,#fff)]">{children}</div>
      </motion.div>
    </div>
  )
}
