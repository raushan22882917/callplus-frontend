"use client"

/* A 3D parallax scene (after Aceternity's 3D card and hero parallax): the whole stage tilts toward
   the pointer on a spring, and each Layer moves by its own depth, so pictures and floating chips
   separate in space. Mouse only; touch and reduced motion keep it still (layers still float gently
   via CSS unless reduced). */

import * as React from "react"
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react"
import { cn } from "@/lib/utils"

type Ctx = { x: MotionValue<number>; y: MotionValue<number> }
const SceneContext = React.createContext<Ctx | null>(null)

export function ParallaxScene({ children, className, tilt = 10 }: { children: React.ReactNode; className?: string; tilt?: number }) {
  const reduced = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 80, damping: 18 })
  const sy = useSpring(y, { stiffness: 80, damping: 18 })
  const rotateY = useTransform(sx, [-1, 1], [-tilt, tilt])
  const rotateX = useTransform(sy, [-1, 1], [tilt * 0.8, -tilt * 0.8])
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return
    const r = e.currentTarget.getBoundingClientRect()
    x.set(((e.clientX - r.left) / r.width) * 2 - 1)
    y.set(((e.clientY - r.top) / r.height) * 2 - 1)
  }
  const leave = () => {
    x.set(0)
    y.set(0)
  }
  return (
    <SceneContext.Provider value={{ x: sx, y: sy }}>
      <div className={cn("[perspective:1400px]", className)} onPointerMove={move} onPointerLeave={leave}>
        <motion.div className="relative h-full w-full [transform-style:preserve-3d]" style={reduced ? undefined : { rotateX, rotateY }}>
          {children}
        </motion.div>
      </div>
    </SceneContext.Provider>
  )
}

/** A layer of a ParallaxScene, pushed `depth` px toward the viewer and shifted with the pointer. */
export function Layer({ depth = 40, className, children, float }: { depth?: number; className?: string; children: React.ReactNode; float?: "a" | "b" | "c" }) {
  const ctx = React.useContext(SceneContext)
  const reduced = useReducedMotion()
  const fallback = useMotionValue(0)
  const tx = useTransform(ctx?.x ?? fallback, [-1, 1], [-depth * 0.35, depth * 0.35])
  const ty = useTransform(ctx?.y ?? fallback, [-1, 1], [-depth * 0.35, depth * 0.35])
  return (
    <motion.div className={cn("absolute", className)} style={reduced ? { z: depth } : { z: depth, x: tx, y: ty }}>
      <div className={float ? `acet-float-${float}` : undefined}>{children}</div>
    </motion.div>
  )
}
