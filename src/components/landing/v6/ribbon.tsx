"use client"

/* The hero ribbon: a twisting band of fine strands drawn on a canvas, arching from the bottom left
   to the top right and slowly turning. Original drawing code; colours follow the CallPlus brand.
   It pauses when off screen or in a hidden tab, and is drawn once, still, for reduced motion. */

import * as React from "react"
import { useReducedMotion } from "motion/react"

const STOPS = ["#1d4ed8", "#2b84ff", "#22d3ee", "#10b981", "#8b5cf6", "#ec4899"]

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const RGB = STOPS.map(hexToRgb)

/** Colour at t in [0,1] along the palette. */
function paletteAt(t: number) {
  const x = Math.min(0.9999, Math.max(0, t)) * (RGB.length - 1)
  const i = Math.floor(x)
  const f = x - i
  const a = RGB[i]
  const b = RGB[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

export function Ribbon({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    let raf = 0
    let visible = true
    let w = 0
    let h = 0

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const r = canvas.getBoundingClientRect()
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const STRANDS = 46
    const SAMPLES = 90

    const draw = (time: number) => {
      const t = time / 1000
      ctx.clearRect(0, 0, w, h)
      // The spine: a cubic curve rising from below the bottom, arching over to the right edge, so the
      // band stays clear of the left-aligned headline.
      const p0 = [0.22 * w, 1.12 * h]
      const p1 = [0.42 * w, 0.18 * h + Math.sin(t * 0.35) * 0.04 * h]
      const p2 = [0.86 * w, 0.0 * h + Math.cos(t * 0.3) * 0.05 * h]
      const p3 = [1.1 * w, 0.62 * h]
      const width = Math.min(w, h) * 0.2
      for (let k = 0; k < STRANDS; k++) {
        const u = k / (STRANDS - 1) // 0..1 across the band
        const off = u * 2 - 1
        ctx.beginPath()
        for (let i = 0; i <= SAMPLES; i++) {
          const s = i / SAMPLES
          const m = 1 - s
          const x = m * m * m * p0[0] + 3 * m * m * s * p1[0] + 3 * m * s * s * p2[0] + s * s * s * p3[0]
          const y = m * m * m * p0[1] + 3 * m * m * s * p1[1] + 3 * m * s * s * p2[1] + s * s * s * p3[1]
          const dx = -3 * m * m * p0[0] + 3 * (m * m - 2 * m * s) * p1[0] + 3 * (2 * m * s - s * s) * p2[0] + 3 * s * s * p3[0]
          const dy = -3 * m * m * p0[1] + 3 * (m * m - 2 * m * s) * p1[1] + 3 * (2 * m * s - s * s) * p2[1] + 3 * s * s * p3[1]
          const len = Math.hypot(dx, dy) || 1
          const nx = -dy / len
          const ny = dx / len
          // Width swells in the middle and the band twists along its length.
          const twist = Math.cos(s * Math.PI * 1.6 + t * 0.6)
          const wd = width * (0.35 + 0.65 * Math.sin(Math.PI * s)) * (0.25 + 0.75 * Math.abs(twist))
          const px = x + nx * off * wd
          const py = y + ny * off * wd
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        const [r, g, b] = paletteAt((u + Math.sin(t * 0.2) * 0.08 + 0.08) % 1)
        // Strands near the band's edges are darker, which reads as a rounded, lit surface.
        const light = 0.7 + 0.3 * Math.cos(off * Math.PI * 0.5)
        ctx.strokeStyle = `rgba(${Math.round(r * light)}, ${Math.round(g * light)}, ${Math.round(b * light)}, 0.85)`
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
    }

    const loop = (time: number) => {
      draw(time)
      if (visible) raf = requestAnimationFrame(loop)
    }

    resize()
    const ro = new ResizeObserver(() => {
      resize()
      if (reduced) draw(4000)
    })
    ro.observe(canvas)

    if (reduced) {
      draw(4000)
      return () => ro.disconnect()
    }

    const io = new IntersectionObserver(([e]) => {
      const was = visible
      visible = e.isIntersecting
      if (visible && !was) raf = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [reduced])

  return <canvas ref={ref} className={className} aria-hidden />
}
