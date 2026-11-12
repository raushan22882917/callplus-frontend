"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * Shared landing primitives. Soft, tactile surfaces (see neu.css): raised cards and keys, pressed
 * wells, cool grey, and one graphite section. Headlines are set in the headline face; the words that
 * matter most are <strong> and take the darker ink.
 */

export const MUTED = "text-[#71717a]"
export const LINE = "border-[#e4e4e7]"
export const ACCENT = "font-bold text-[#18181b]"

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12", className)}>{children}</div>
}

/** A small, widely spaced uppercase label above a heading. The icon prop is kept for callers but not drawn. */
export function Eyebrow({ children, className }: { children: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return <p className={cn("lp-eyebrow", className)}>{children}</p>
}

/** One section wrapper. `dark` is the graphite slab. */
export function Section({
  id,
  className,
  dark,
  children,
}: {
  id?: string
  className?: string
  dark?: boolean
  children: React.ReactNode
}) {
  return (
    <section id={id} className={cn("scroll-mt-8 py-[clamp(64px,8vw,120px)]", dark && "lp-dark", className)}>
      <Container>{children}</Container>
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  accent,
  lead,
  className,
}: {
  eyebrow: string
  icon?: React.ReactNode
  title: string
  accent?: string
  lead?: string
  className?: string
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="lp-head mt-5 text-[clamp(38px,5.2vw,64px)]">
        {title}
        {accent ? (
          <>
            {" "}
            <strong>{accent}</strong>
          </>
        ) : null}
      </h2>
      {lead ? <p className="mt-5 max-w-md text-[16px] leading-relaxed text-[#52525b]">{lead}</p> : null}
    </div>
  )
}

/** A raised slab. */
export const card = "lp-raised lp-hover"

/** Fades content up once it scrolls into view. Static for reduced-motion users. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [shown, setShown] = React.useState(false)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className={cn("cp-motion min-w-0 transition-all duration-700 ease-out", shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0", className)}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </div>
  )
}

/** The main action is a graphite key; the quiet one is an underlined link. */
export const ctaPrimary = "lp-key lp-key-dark"
export const ctaQuiet = "lp-link"
