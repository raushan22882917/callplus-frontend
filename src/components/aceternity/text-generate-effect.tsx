"use client"

/* Text generate effect (after Aceternity UI): words rise out of a blur one after another. The full
   sentence is in the DOM from the start, so screen readers and search engines read it whole. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"

export type Word = { text: string; className?: string }

export function TextGenerateEffect({
  words,
  delay = 0,
  stagger = 0.07,
  className,
}: {
  /** A plain sentence, or words with their own classes (for an accent word). */
  words: string | Word[]
  delay?: number
  stagger?: number
  className?: string
}) {
  const reduced = useReducedMotion()
  const list: Word[] = typeof words === "string" ? words.split(" ").map((text) => ({ text })) : words
  return (
    <span className={className}>
      {list.map((w, i) => (
        <React.Fragment key={`${w.text}-${i}`}>
          <motion.span
            className={cn("inline-block", w.className)}
            initial={reduced ? false : { opacity: 0, y: 18, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: delay + i * stagger, ease: [0.22, 1, 0.36, 1] }}
          >
            {w.text}
          </motion.span>
          {i < list.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  )
}
