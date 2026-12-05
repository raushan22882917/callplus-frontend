"use client"

/* A number that counts up once when it scrolls into view. The final value is what renders on the
   server and for reduced motion, so the real figure is always in the HTML. */

import * as React from "react"
import { animate, useInView, useReducedMotion } from "motion/react"

export function CountUp({ to, className, duration = 1.4 }: { to: number; className?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduced = useReducedMotion()
  React.useEffect(() => {
    const el = ref.current
    if (!el || !inView || reduced) return
    const controls = animate(0, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        el.textContent = String(Math.round(v))
      },
    })
    return () => controls.stop()
  }, [inView, reduced, to, duration])
  return (
    <span ref={ref} className={className}>
      {to}
    </span>
  )
}
