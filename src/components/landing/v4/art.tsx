/* Illustrations for the landing page, drawn in SVG instead of photos and video: the AI
   receptionist's face, an isometric city of businesses, and one scene per business type.
   Everything is deterministic (no randomness), so server and client render the same markup. */

import * as React from "react"
import { motion, useTransform, type MotionValue } from "motion/react"
import type { LucideIcon } from "lucide-react"

/* ------------------------------------------------------------------ the receptionist's face */

export function RobotFace({ size = 48, className = "" }: { size?: number; className?: string }) {
  const id = React.useId().replace(/:/g, "")
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden>
      <defs>
        <radialGradient id={`bg${id}`} cx="35%" cy="25%" r="80%">
          <stop offset="0" stopColor="#e9f3ff" />
          <stop offset="1" stopColor="#bcd7ff" />
        </radialGradient>
        <linearGradient id={`head${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfe6f1" />
        </linearGradient>
        <linearGradient id={`visor${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2a4a" />
          <stop offset="1" stopColor="#0c1427" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#bg${id})`} />
      {/* shoulders */}
      <path d="M12 64c2-11 10-16 20-16s18 5 20 16z" fill="#f4f7fb" />
      <path d="M26 49h12v4a6 6 0 0 1-12 0z" fill="#cfd9e8" />
      {/* head */}
      <rect x="15" y="14" width="34" height="31" rx="14" fill={`url(#head${id})`} />
      <rect x="19" y="20" width="26" height="17" rx="8.5" fill={`url(#visor${id})`} />
      <g className="lp4-blink">
        <rect x="24" y="25" width="5" height="6" rx="2.5" fill="#5ee7ff" />
        <rect x="35" y="25" width="5" height="6" rx="2.5" fill="#5ee7ff" />
      </g>
      <path d="M28 33.5q4 2.6 8 0" stroke="#5ee7ff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {/* headset */}
      <path d="M13 31a19 19 0 0 1 38 0" stroke="#9aa9c2" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <rect x="9.5" y="27" width="7" height="11" rx="3.5" fill="#7d8da8" />
      <rect x="47.5" y="27" width="7" height="11" rx="3.5" fill="#7d8da8" />
      <path d="M13 37q1 7 11 7.5" stroke="#7d8da8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="25" cy="44.5" r="2" fill="#2b84ff" />
      <circle cx="32" cy="55" r="2.2" fill="#2b84ff" className="lp4-core" />
    </svg>
  )
}

/* ------------------------------------------------------------------ isometric helpers */

const C30 = Math.cos(Math.PI / 6)
const S30 = 0.5

type Pt = [number, number]

function iso(x: number, y: number, z: number, s: number): Pt {
  return [(x - y) * C30 * s, (x + y) * S30 * s - z * s]
}

function poly(points: Pt[]) {
  return points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")
}

/** Lightens (amount > 0) or darkens (amount < 0) a #rrggbb colour. */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1, 7), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amount < 0 ? v * amount : (255 - v) * amount))))
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return `rgb(${r},${g},${b})`
}

/** One isometric box: top, left (front) and right faces, with optional window rows. */
function Box({
  x,
  y,
  w,
  d,
  h,
  s,
  color,
  windows = 0,
  roof,
}: {
  x: number
  y: number
  w: number
  d: number
  h: number
  s: number
  color: string
  windows?: number
  roof?: string
}) {
  const top = [iso(x, y, h, s), iso(x + w, y, h, s), iso(x + w, y + d, h, s), iso(x, y + d, h, s)]
  const left = [iso(x, y + d, 0, s), iso(x + w, y + d, 0, s), iso(x + w, y + d, h, s), iso(x, y + d, h, s)]
  const right = [iso(x + w, y, 0, s), iso(x + w, y + d, 0, s), iso(x + w, y + d, h, s), iso(x + w, y, h, s)]
  const rows: React.ReactNode[] = []
  for (let r = 0; r < windows; r++) {
    const z = ((r + 0.55) / (windows + 0.4)) * h
    const zz = z + Math.min(0.12, h / (windows * 3))
    rows.push(
      <polygon key={`l${r}`} points={poly([iso(x + w * 0.12, y + d, z, s), iso(x + w * 0.88, y + d, z, s), iso(x + w * 0.88, y + d, zz, s), iso(x + w * 0.12, y + d, zz, s)])} fill="#ffffff" opacity="0.55" />,
      <polygon key={`r${r}`} points={poly([iso(x + w, y + d * 0.12, z, s), iso(x + w, y + d * 0.88, z, s), iso(x + w, y + d * 0.88, zz, s), iso(x + w, y + d * 0.12, zz, s)])} fill="#ffffff" opacity="0.35" />,
    )
  }
  return (
    <g>
      <polygon points={poly(left)} fill={shade(color, -0.12)} />
      <polygon points={poly(right)} fill={shade(color, -0.28)} />
      <polygon points={poly(top)} fill={roof ?? shade(color, 0.25)} />
      {rows}
    </g>
  )
}

/* ------------------------------------------------------------------ the city */

const CITY_COLORS = ["#7aa7ff", "#ffb36b", "#8fd6b4", "#c3a6ff", "#ff8fa8", "#6fd3e8", "#ffd166", "#a3b8d8"]
const N = 11
const HUB = 5

/** Deterministic pseudo-random in [0, 1) for a grid cell. */
function cell(i: number, j: number, salt = 0) {
  const v = Math.sin(i * 127.1 + j * 311.7 + salt * 74.7) * 43758.5453
  return v - Math.floor(v)
}

/** A building that rises out of the ground as `grow` goes from its `start` to `start + 0.3`. */
function Rising({ grow, start, children }: { grow: MotionValue<number>; start: number; children: React.ReactNode }) {
  const scaleY = useTransform(grow, [start, start + 0.3], [0, 1])
  const opacity = useTransform(grow, [start, start + 0.08], [0, 1])
  return (
    <motion.g style={{ scaleY, opacity, transformBox: "fill-box", transformOrigin: "50% 100%" }}>
      {children}
    </motion.g>
  )
}

/** An isometric city of shops, clinics and offices around a glowing CallPlus hub, with calls
 *  travelling along the roads. `muted` draws it as a quiet grey backdrop. With `grow`, the
 *  buildings rise from the hub outwards as that value goes from 0 to 1. */
export function IsoCity({ muted = false, className = "", grow }: { muted?: boolean; className?: string; grow?: MotionValue<number> }) {
  const s = 60
  const blocks: { i: number; j: number; h: number; color: string; kind: number }[] = []
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (i % 3 === 2 || j % 3 === 2) continue // roads
      if (Math.abs(i - HUB) <= 1 && Math.abs(j - HUB) <= 1) continue // the hub's square
      const r = cell(i, j)
      const dist = Math.hypot(i - HUB, j - HUB)
      const h = 0.35 + r * (dist < 4 ? 2.4 : 1.3)
      blocks.push({ i, j, h, color: CITY_COLORS[Math.floor(cell(i, j, 1) * CITY_COLORS.length)], kind: Math.floor(cell(i, j, 2) * 4) })
    }
  }
  blocks.sort((a, b) => a.i + a.j - (b.i + b.j))

  const ground = [iso(-0.5, -0.5, 0, s), iso(N + 0.5, -0.5, 0, s), iso(N + 0.5, N + 0.5, 0, s), iso(-0.5, N + 0.5, 0, s)]
  const minX = ground[3][0] - 20
  const maxX = ground[1][0] + 20
  const minY = iso(0, 0, 3.2, s)[1] - 20
  const maxY = ground[2][1] + 20
  const hub = iso(HUB + 0.5, HUB + 0.5, 0, s)
  // Calls: from the hub out along the roads to a few buildings.
  const routes: Pt[][] = [
    [iso(HUB + 0.5, HUB + 0.5, 0, s), iso(HUB + 0.5, 2.5, 0, s), iso(1.5, 2.5, 0, s)],
    [iso(HUB + 0.5, HUB + 0.5, 0, s), iso(8.5, HUB + 0.5, 0, s), iso(8.5, 9.5, 0, s)],
    [iso(HUB + 0.5, HUB + 0.5, 0, s), iso(HUB + 0.5, 8.5, 0, s), iso(1.5, 8.5, 0, s)],
    [iso(HUB + 0.5, HUB + 0.5, 0, s), iso(2.5, HUB + 0.5, 0, s), iso(2.5, 0.5, 0, s)],
    [iso(HUB + 0.5, HUB + 0.5, 0, s), iso(8.5, HUB + 0.5, 0, s), iso(8.5, 0.5, 0, s)],
  ]

  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <radialGradient id="lp4-hubglow">
          <stop offset="0" stopColor="#34d399" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#2b84ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#2b84ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={poly(ground)} fill={muted ? "#eceef2" : "#e8eef7"} />
      {/* roads */}
      {[2, 5, 8].map((k) => (
        <g key={k}>
          <polygon points={poly([iso(k, -0.5, 0, s), iso(k + 1, -0.5, 0, s), iso(k + 1, N + 0.5, 0, s), iso(k, N + 0.5, 0, s)])} fill={muted ? "#e2e5ea" : "#d7deea"} />
          <polygon points={poly([iso(-0.5, k, 0, s), iso(N + 0.5, k, 0, s), iso(N + 0.5, k + 1, 0, s), iso(-0.5, k + 1, 0, s)])} fill={muted ? "#e2e5ea" : "#d7deea"} />
        </g>
      ))}
      {/* the hub plaza */}
      <polygon points={poly([iso(HUB - 1, HUB - 1, 0, s), iso(HUB + 2, HUB - 1, 0, s), iso(HUB + 2, HUB + 2, 0, s), iso(HUB - 1, HUB + 2, 0, s)])} fill={muted ? "#e6e8ec" : "#dff5ec"} />
      {!muted && <ellipse cx={hub[0]} cy={hub[1]} rx={s * 2.6} ry={s * 1.5} fill="url(#lp4-hubglow)" className="lp4-hub-glow" />}
      {/* calls on the roads */}
      {!muted &&
        routes.map((r, k) => (
          <polyline key={k} points={poly(r)} fill="none" stroke="#2b84ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="10 14" className="lp4-route" style={{ animationDelay: `${k * 0.4}s` }} />
        ))}
      {/* trees */}
      {blocks.slice(0, 18).map((b, k) =>
        b.kind === 0 ? (
          <g key={`t${k}`}>
            <ellipse cx={iso(b.i + 0.9, b.j + 0.95, 0, s)[0]} cy={iso(b.i + 0.9, b.j + 0.95, 0.25, s)[1]} rx="7" ry="7" fill={muted ? "#d5d9e0" : "#7fd1a4"} />
          </g>
        ) : null,
      )}
      {/* buildings, back to front */}
      {blocks.map((b, k) => {
        const building = (
          <>
            <Box x={b.i + 0.08} y={b.j + 0.08} w={0.84} d={0.84} h={b.h} s={s} color={muted ? "#c9ced7" : b.color} windows={Math.max(1, Math.round(b.h * 2.2))} />
            {b.kind === 1 && b.h < 1.2 && <Box x={b.i + 0.3} y={b.j + 0.3} w={0.4} d={0.4} h={b.h + 0.35} s={s} color={muted ? "#bfc5cf" : b.color} />}
          </>
        )
        if (!grow) return <g key={k}>{building}</g>
        const start = (Math.hypot(b.i - HUB, b.j - HUB) / 8) * 0.55
        return (
          <Rising key={k} grow={grow} start={start}>
            {building}
          </Rising>
        )
      })}
      {/* the hub itself: a glass dome with the CallPlus ring */}
      <g transform={`translate(${hub[0]} ${hub[1]})`}>
        <ellipse rx={s * 1.25} ry={s * 0.72} fill={muted ? "#d9dde3" : "#ffffff"} opacity="0.9" />
        <ellipse rx={s * 1.25} ry={s * 0.72} fill="none" stroke={muted ? "#c4c9d2" : "#34d399"} strokeWidth="4" className={muted ? undefined : "lp4-hub-ring"} />
        <ellipse rx={s * 0.85} ry={s * 0.49} fill="none" stroke={muted ? "#ccd1d9" : "#2b84ff"} strokeWidth="2" strokeDasharray="6 8" />
        <path d={`M${-s * 0.7} 0 a ${s * 0.7} ${s * 0.75} 0 0 1 ${s * 1.4} 0`} fill={muted ? "#e4e7ec" : "#e6f6ff"} stroke={muted ? "#cfd4dc" : "#9cd3ff"} strokeWidth="2" />
        <text y={-s * 0.18} textAnchor="middle" fontSize="20" fontWeight="700" fill={muted ? "#b3b9c4" : "#0e0f13"} letterSpacing="1">
          CALLPLUS
        </text>
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ a scene per business */

/** The card picture: the receptionist at its desk with what that business is about floating
 *  beside it, on the business's colour. */
export function BizScene({ icon: Icon, tint, line }: { icon: LucideIcon; tint: string; line: string }) {
  const s = 46
  const deskTop = iso(0, 0, 0.75, s)
  return (
    <svg viewBox="-150 -150 300 230" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <rect x="-150" y="-150" width="300" height="230" fill={shade(tint, 0.86)} />
      <circle cx="70" cy="-95" r="70" fill={shade(tint, 0.72)} />
      <circle cx="-110" cy="40" r="55" fill={shade(tint, 0.78)} />
      {/* floor tile */}
      <polygon points={poly([iso(-1.6, -1.6, 0, s), iso(1.6, -1.6, 0, s), iso(1.6, 1.6, 0, s), iso(-1.6, 1.6, 0, s)])} fill={shade(tint, 0.62)} transform="translate(0 30)" />
      {/* receptionist behind the desk */}
      <g transform={`translate(${deskTop[0] - 30} ${deskTop[1] - 70})`}>
        <RobotFace size={64} />
      </g>
      {/* the desk */}
      <g transform="translate(0 30)">
        <Box x={-0.9} y={-0.35} w={1.8} d={0.7} h={0.75} s={s} color="#ffffff" roof={shade(tint, 0.9)} />
        <Box x={-0.75} y={-0.25} w={0.38} d={0.26} h={0.95} s={s} color="#2b3550" />
      </g>
      {/* floating prop */}
      <g className="lp4-float">
        <circle cx="78" cy="-62" r="30" fill="#ffffff" opacity="0.9" />
        <circle cx="78" cy="-62" r="30" fill="none" stroke={tint} strokeWidth="2" />
        <Icon x={60} y={-80} width={36} height={36} color={tint} strokeWidth={1.8} />
      </g>
      {/* speech bubble */}
      <g className="lp4-float-2">
        <rect x="-140" y="28" width={Math.max(92, line.length * 6.4 + 22)} height="30" rx="15" fill="#ffffff" />
        <path d="M-112 29 l6 -10 l8 10z" fill="#ffffff" />
        <text x="-129" y="48" fontSize="12" fontWeight="600" fill="#0e0f13">
          {line}
        </text>
      </g>
      {/* sound waves */}
      <g stroke={tint} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.8">
        <path d="M36 -10 q8 10 0 20" className="lp4-wave1" />
        <path d="M44 -16 q13 16 0 32" className="lp4-wave2" />
      </g>
    </svg>
  )
}
