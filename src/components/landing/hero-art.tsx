import * as React from "react"

/* ────────────────────────────────────────────────────────────────────
   Vector artwork for the hero: the human caller, the AI agent, the call
   hub between them, and the voice ribbons that join them. Drawn in code so
   it stays crisp at any size and needs no image files.
   Every number is rounded so the server and the browser render identical markup.
   ──────────────────────────────────────────────────────────────────── */

const f1 = (n: number) => n.toFixed(1)

/** Tiny deterministic generator, so the "random" dust is the same on server and client. */
function lcg(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

/* ── the human ──────────────────────────────────────────────────────── */

export function HumanAvatar() {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="A customer smiling as she talks on the phone" className="h-full w-full">
      <defs>
        <clipPath id="hh-hclip">
          <circle cx="100" cy="100" r="100" />
        </clipPath>
        <radialGradient id="hh-hbg" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#f2fffa" />
          <stop offset="1" stopColor="#c6f0e1" />
        </radialGradient>
        <linearGradient id="hh-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d49a76" />
          <stop offset="1" stopColor="#bf8562" />
        </linearGradient>
        <linearGradient id="hh-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2430" />
          <stop offset="1" stopColor="#120f16" />
        </linearGradient>
      </defs>
      <g clipPath="url(#hh-hclip)">
        <rect width="200" height="200" fill="url(#hh-hbg)" />
        {/* hair behind the head */}
        <path d="M52 100 C44 38 156 34 148 100 C152 138 146 168 128 182 L72 182 C54 168 48 138 52 100 Z" fill="url(#hh-hair)" />
        {/* shoulders and top */}
        <path d="M14 205 C20 165 58 148 100 148 C142 148 180 165 186 205 Z" fill="#f4ece0" />
        <path d="M76 150 C86 168 114 168 124 150 C116 146 84 146 76 150 Z" fill="#e4d8c6" />
        {/* neck */}
        <path d="M86 122 H114 V152 C108 162 92 162 86 152 Z" fill="#b9805d" />
        {/* face */}
        <ellipse cx="100" cy="98" rx="33" ry="40" fill="url(#hh-skin)" />
        {/* fringe, swept to one side */}
        <path d="M64 92 C62 52 138 46 138 90 C124 70 98 62 78 74 C70 80 66 86 64 92 Z" fill="url(#hh-hair)" />
        {/* eyes and brows */}
        <ellipse cx="88" cy="99" rx="3.4" ry="4" fill="#1d1519" />
        <ellipse cx="112" cy="99" rx="3.4" ry="4" fill="#1d1519" />
        <circle cx="89.2" cy="97.6" r="1.1" fill="#fff" />
        <circle cx="113.2" cy="97.6" r="1.1" fill="#fff" />
        <path d="M81 90 Q88 86 95 90 M105 90 Q112 86 119 90" stroke="#2a1d20" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* cheeks and smile */}
        <circle cx="78" cy="113" r="6" fill="#e58a7c" opacity="0.28" />
        <circle cx="122" cy="113" r="6" fill="#e58a7c" opacity="0.28" />
        <path d="M86 114 Q100 132 114 114 Q100 120 86 114 Z" fill="#fff" stroke="#9a4d3f" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M100 100 Q98 108 101 110" stroke="#a76e4f" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        {/* earring */}
        <circle cx="67" cy="110" r="2.4" fill="#e9c46a" />
        {/* phone at her ear, held in her hand */}
        <g transform="rotate(10 138 106)">
          <rect x="130" y="76" width="16" height="44" rx="4.5" fill="#15171c" />
          <rect x="132.5" y="80" width="11" height="3" rx="1.5" fill="#2b2f38" />
        </g>
        <path d="M122 108 C122 100 128 98 134 100 L146 104 C151 106 151 116 146 122 L136 134 C130 138 122 134 123 126 Z" fill="url(#hh-skin)" />
        <path d="M129 112 H143 M130 118 H144 M131 124 H142" stroke="#a9704e" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/* ── the AI ─────────────────────────────────────────────────────────── */

export function RobotAvatar() {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="A friendly AI agent wearing a headset" className="h-full w-full">
      <defs>
        <clipPath id="hh-rclip">
          <circle cx="100" cy="100" r="100" />
        </clipPath>
        <radialGradient id="hh-rbg" cx="50%" cy="40%" r="70%">
          <stop offset="0" stopColor="#f2fffa" />
          <stop offset="1" stopColor="#c6f0e1" />
        </radialGradient>
        <linearGradient id="hh-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dde6ea" />
        </linearGradient>
        <filter id="hh-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g clipPath="url(#hh-rclip)">
        <rect width="200" height="200" fill="url(#hh-rbg)" />
        {/* shoulders */}
        <path d="M22 205 C28 168 62 152 100 152 C138 152 172 168 178 205 Z" fill="url(#hh-shell)" stroke="#d3dce1" strokeWidth="1.5" />
        <path d="M84 156 C92 172 108 172 116 156" fill="none" stroke="#22e08a" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="184" r="5" fill="#22e08a" filter="url(#hh-glow)" />
        {/* neck */}
        <rect x="88" y="132" width="24" height="24" rx="8" fill="#2a2f37" />
        {/* headband */}
        <path d="M50 92 C44 30 156 30 150 92" fill="none" stroke="#1d2128" strokeWidth="9" strokeLinecap="round" />
        {/* head */}
        <rect x="50" y="52" width="100" height="88" rx="40" fill="url(#hh-shell)" stroke="#d3dce1" strokeWidth="1.5" />
        {/* face plate */}
        <rect x="62" y="68" width="76" height="56" rx="25" fill="#0e1116" />
        <path d="M70 78 C80 72 100 72 112 76" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* eyes */}
        <rect x="78" y="85" width="13" height="24" rx="6.5" fill="#25e68c" filter="url(#hh-glow)" />
        <rect x="109" y="85" width="13" height="24" rx="6.5" fill="#25e68c" filter="url(#hh-glow)" />
        {/* ear cups */}
        <rect x="38" y="84" width="18" height="38" rx="9" fill="#20242b" />
        <rect x="144" y="84" width="18" height="38" rx="9" fill="#20242b" />
        <circle cx="153" cy="103" r="5.5" fill="none" stroke="#22e08a" strokeWidth="2.6" filter="url(#hh-glow)" />
        {/* microphone boom */}
        <path d="M44 120 C40 144 64 152 86 142" fill="none" stroke="#20242b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="88" cy="142" r="6" fill="#20242b" />
        <circle cx="88" cy="142" r="2.2" fill="#22e08a" />
      </g>
    </svg>
  )
}

/* ── the call hub ───────────────────────────────────────────────────── */

export function CallHub() {
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label="A live call" className="h-full w-full">
      <defs>
        <linearGradient id="hh-hub" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3ee879" />
          <stop offset="1" stopColor="#0c9c63" />
        </linearGradient>
        <filter id="hh-hubglow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <circle cx="100" cy="106" r="84" fill="#22c55e" opacity="0.35" filter="url(#hh-hubglow)" />
      <circle cx="100" cy="100" r="86" fill="url(#hh-hub)" />
      <circle cx="100" cy="100" r="86" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" />
      {/* a chat bubble with a handset inside: voice and messages in one place */}
      <path d="M100 52 a44 44 0 1 1 -22.5 82.2 L58 142 l8.2-18.6 A44 44 0 0 1 100 52 Z" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
      <g transform="translate(78 78) scale(1.83)">
        <path
          d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
          fill="#fff"
        />
      </g>
    </svg>
  )
}

/* ── the voice ribbons that join them ───────────────────────────────── */

const W = 1980
const H = 470
const CY = 273

function ribbon(x0: number, x1: number, amp: number, freq: number, phase: number, mirror: boolean) {
  const steps = 48
  let d = ""
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const env = 0.3 + 0.7 * Math.pow(Math.sin(Math.PI * t), 0.85)
    const wave = Math.sin(Math.PI * 2 * freq * (mirror ? 1 - t : t) + phase)
    d += `${i === 0 ? "M" : "L"}${f1(x0 + (x1 - x0) * t)},${f1(CY + amp * env * wave)} `
  }
  return d.trim()
}

function bars(from: number, count: number, seed: number) {
  const rnd = lcg(seed)
  return Array.from({ length: count }, (_, i) => {
    const centre = Math.sin((i / (count - 1)) * Math.PI)
    return { x: from + i * 9.5, h: Math.round(18 + centre * 92 * (0.5 + rnd() * 0.6) + rnd() * 16), d: Math.round(i * 53) }
  })
}

export function VoiceRibbons() {
  const left = Array.from({ length: 15 }, (_, i) => ({
    d: ribbon(566, 892, 46 + (i % 5) * 15, 1.5 + (i % 4) * 0.32, i * 0.55, false),
    w: 1.1 + (i % 3) * 0.8,
    o: 0.5 + (i % 4) * 0.13,
    delay: i * 0.18,
  }))
  const right = Array.from({ length: 15 }, (_, i) => ({
    d: ribbon(1088, 1412, 46 + (i % 5) * 15, 1.5 + (i % 4) * 0.32, i * 0.6 + 1, true),
    w: 1.1 + (i % 3) * 0.8,
    o: 0.5 + (i % 4) * 0.13,
    delay: i * 0.18,
  }))
  const dust = (() => {
    const rnd = lcg(7)
    const colours = ["#2b8cf0", "#14b8a6", "#22c55e", "#0ea5e9", "#16a34a"]
    return Array.from({ length: 70 }, (_, i) => {
      const x = 560 + rnd() * 860
      const spread = 40 + 95 * Math.sin(Math.PI * ((x - 560) / 860))
      return { x: f1(x), y: f1(CY + (rnd() - 0.5) * 2 * spread), r: f1(1.2 + rnd() * 2.6), c: colours[i % colours.length], o: f1(0.35 + rnd() * 0.5) }
    })
  })()
  const leftBars = bars(738, 16, 3)
  const rightBars = bars(1102, 16, 9)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" className="hh-ribbons">
      <defs>
        <linearGradient id="hh-rl" gradientUnits="userSpaceOnUse" x1="566" y1="0" x2="892" y2="0">
          <stop offset="0" stopColor="#2b8cf0" />
          <stop offset="0.5" stopColor="#12b9c9" />
          <stop offset="1" stopColor="#22d68a" />
        </linearGradient>
        <linearGradient id="hh-rr" gradientUnits="userSpaceOnUse" x1="1088" y1="0" x2="1412" y2="0">
          <stop offset="0" stopColor="#22d68a" />
          <stop offset="0.5" stopColor="#12b9c9" />
          <stop offset="1" stopColor="#2b8cf0" />
        </linearGradient>
        <linearGradient id="hh-fill-l" gradientUnits="userSpaceOnUse" x1="566" y1="0" x2="892" y2="0">
          <stop offset="0" stopColor="#2b8cf0" stopOpacity="0.05" />
          <stop offset="0.45" stopColor="#14b8c6" stopOpacity="0.62" />
          <stop offset="1" stopColor="#22d68a" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="hh-fill-r" gradientUnits="userSpaceOnUse" x1="1088" y1="0" x2="1412" y2="0">
          <stop offset="0" stopColor="#22d68a" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#14b8c6" stopOpacity="0.62" />
          <stop offset="1" stopColor="#2b8cf0" stopOpacity="0.05" />
        </linearGradient>
        <filter id="hh-soft" x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      {/* soft body of colour behind the lines */}
      <path d={`${ribbon(566, 892, 74, 1.7, 0.4, false)} L892,${CY - 40} L566,${CY - 40} Z`} fill="url(#hh-fill-l)" filter="url(#hh-soft)" />
      <path d={`${ribbon(1088, 1412, 74, 1.7, 1.2, true)} L1412,${CY - 40} L1088,${CY - 40} Z`} fill="url(#hh-fill-r)" filter="url(#hh-soft)" />

      {left.map((r, i) => (
        <path key={`l${i}`} d={r.d} fill="none" stroke="url(#hh-rl)" strokeWidth={r.w} strokeLinecap="round" opacity={r.o.toFixed(2)} className="hh-flow" style={{ animationDelay: `${r.delay}s` }} />
      ))}
      {right.map((r, i) => (
        <path key={`r${i}`} d={r.d} fill="none" stroke="url(#hh-rr)" strokeWidth={r.w} strokeLinecap="round" opacity={r.o.toFixed(2)} className="hh-flow" style={{ animationDelay: `${r.delay}s` }} />
      ))}

      {/* the voice itself: white bars riding the ribbons */}
      {[...leftBars, ...rightBars].map((b, i) => (
        <rect key={`b${i}`} x={b.x} y={CY - b.h / 2} width="5" height={b.h} rx="2.5" fill="#fff" stroke="#8fdcec" strokeWidth="1" className="hh-bar" style={{ animationDelay: `${b.d}ms`, transformOrigin: `${b.x + 2}px ${CY}px` }} />
      ))}

      {dust.map((p, i) => (
        <circle key={`d${i}`} cx={p.x} cy={p.y} r={p.r} fill={p.c} opacity={p.o} />
      ))}
    </svg>
  )
}
