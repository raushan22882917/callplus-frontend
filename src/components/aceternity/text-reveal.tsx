"use client"

/* Text reveal on scroll (after Aceternity UI / Magic UI): a paragraph whose words light up, from
   faint to full ink, as the visitor scrolls through it. The words are ordinary text from the first
   render (search engines and screen readers get the whole paragraph); only their colour changes.
   Reduced motion: shown at full ink. */

import * as React from "react"
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react"
import { cn } from "@/lib/utils"

function RevealWord({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.22, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

export function TextRevealOnScroll({ text, className, as: Tag = "p", id }: { text: string; className?: string; as?: "p" | "div"; id?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] })
  const words = text.split(" ")
  return (
    <div ref={ref} id={id}>
      <Tag className={cn(className)}>
        {reduced
          ? text
          : words.map((w, i) => (
              <RevealWord key={i} progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 2) / words.length)]}>
                {w}
              </RevealWord>
            ))}
      </Tag>
    </div>
  )
}
