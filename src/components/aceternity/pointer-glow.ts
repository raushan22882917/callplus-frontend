import type { PointerEvent } from "react"

/**
 * Card spotlight (after Aceternity UI) for app cards: give the element the `acet-glow` class and this
 * as onPointerMove, and a faint light follows the mouse across it. It writes CSS variables only, so
 * it never re-renders React; touch input is ignored. Styles: aceternity.css.
 */
export function trackPointer(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  el.style.setProperty("--acet-x", `${e.clientX - r.left}px`)
  el.style.setProperty("--acet-y", `${e.clientY - r.top}px`)
}
