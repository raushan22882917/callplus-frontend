"use client"

import * as React from "react"

/**
 * Two streams of light dots that flow between the customer, the call hub and the
 * AI agent. Drawn on a canvas that fills the hero stage; positions are fractions
 * of its size, so it lines up with the avatars at any width. Static for
 * reduced-motion users, and paused while off-screen.
 */
const ENDS = { left: 0.221, hub: 0.5, right: 0.777, y: 0.58 }
const COUNT = 220

type Dot = { t: number; lane: number; speed: number; amp: number; phase: number; size: number; seg: 0 | 1 }

function makeDots(): Dot[] {
  // A fixed pseudo-random sequence, so every render starts from the same picture.
  let seed = 7
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  return Array.from({ length: COUNT }, (_, i) => ({
    t: rnd(),
    lane: rnd() * 2 - 1,
    speed: 0.05 + rnd() * 0.07,
    amp: 0.012 + rnd() * 0.05,
    phase: rnd() * Math.PI * 2,
    size: 0.7 + rnd() * 1.7,
    seg: (i % 2) as 0 | 1,
  }))
}

export function ParticleWave({ className }: { className?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null)

  React.useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dots = makeDots()
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0
    let h = 0
    let raf = 0
    let visible = true
    let last = performance.now()

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      ctx.clearRect(0, 0, w, h)
      const narrow = w < 640
      const left = (narrow ? 0.17 : ENDS.left) * w
      const right = (narrow ? 0.83 : ENDS.right) * w
      const hub = ENDS.hub * w
      const y0 = ENDS.y * h
      const gap = (narrow ? 0.11 : 0.075) * w
      for (const d of dots) {
        if (!reduced) d.t = (d.t + d.speed * dt) % 1
        // the left stream runs customer -> hub, the right one hub -> agent
        const from = d.seg === 0 ? left + gap : hub + gap * 0.75
        const to = d.seg === 0 ? hub - gap * 0.75 : right - gap
        const x = from + (to - from) * d.t
        const fade = Math.sin(d.t * Math.PI)
        const wave = Math.sin(d.t * 9 + d.phase + now / 900) * d.amp * h * (0.35 + fade)
        const y = y0 + d.lane * h * 0.1 * fade + wave
        ctx.globalAlpha = 0.15 + fade * 0.7
        ctx.fillStyle = d.lane > 0 ? "#22c3ae" : "#38a3f5"
        ctx.beginPath()
        ctx.arc(x, y, d.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (!reduced && visible) raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)
    const ro = new ResizeObserver(() => {
      resize()
      if (reduced) raf = requestAnimationFrame(draw)
    })
    ro.observe(canvas)
    const io = new IntersectionObserver((entries) => {
      const on = entries.some((e) => e.isIntersecting)
      if (on && !visible) {
        visible = true
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
      visible = on
    })
    io.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
