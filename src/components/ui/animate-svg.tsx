"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

type HoverAnimation = "redraw"

export function AnimateSvg({
  width = "100%",
  height = "100%",
  viewBox,
  className,
  path,
  strokeColor = "#000000",
  strokeWidth = 3,
  strokeLinecap = "round",
  animationDuration = 1.5,
  animationDelay = 0,
  animationBounce = 0.3,
  reverseAnimation = false,
  enableHoverAnimation = false,
  hoverAnimationType = "redraw",
  hoverStrokeColor,
  preserveAspectRatio = "xMidYMid meet",
}: {
  width?: string | number
  height?: string | number
  viewBox: string
  className?: string
  path: string
  strokeColor?: string
  strokeWidth?: number
  strokeLinecap?: "round" | "butt" | "square"
  animationDuration?: number
  animationDelay?: number
  animationBounce?: number
  reverseAnimation?: boolean
  enableHoverAnimation?: boolean
  hoverAnimationType?: HoverAnimation
  hoverStrokeColor?: string
  preserveAspectRatio?: string
}) {
  const ref = React.useRef<SVGPathElement>(null)
  const [length, setLength] = React.useState(0)
  const [drawn, setDrawn] = React.useState(false)
  const [hovered, setHovered] = React.useState(false)
  const first = React.useRef(true)
  const reduce = useReducedMotion()

  React.useLayoutEffect(() => {
    const len = ref.current?.getTotalLength() ?? 0
    setLength(len)
    if (reduce) {
      setDrawn(true)
      return
    }
    setDrawn(false)
    const id = requestAnimationFrame(() => setDrawn(true))
    return () => cancelAnimationFrame(id)
  }, [path, reduce])

  function redraw() {
    if (!enableHoverAnimation || hoverAnimationType !== "redraw" || reduce) return
    first.current = false
    setDrawn(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)))
  }

  const hidden = reverseAnimation ? 0 : length
  const shown = reverseAnimation ? length : 0
  const bounce = Math.min(0.6, Math.max(0, animationBounce))

  return (
    <svg
      width={width}
      height={height}
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      fill="none"
      className={className}
      aria-hidden
      onMouseEnter={() => {
        setHovered(true)
        redraw()
      }}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.path
        ref={ref}
        d={path}
        stroke={hovered && hoverStrokeColor ? hoverStrokeColor : strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap={strokeLinecap}
        strokeDasharray={length || 1}
        initial={false}
        animate={{ strokeDashoffset: !length || drawn ? shown : hidden }}
        transition={{
          duration: reduce ? 0 : animationDuration,
          delay: drawn && first.current ? animationDelay : 0,
          ease: [0.22, 1 + bounce, 0.36, 1],
        }}
      />
    </svg>
  )
}
