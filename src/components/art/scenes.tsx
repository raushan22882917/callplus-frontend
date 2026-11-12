import * as React from "react"
import { HumanAvatar, RobotAvatar } from "@/components/landing/hero-art"

/**
 * Illustrations drawn in code, so they stay crisp, load instantly and use the
 * product's own palette. Flat shapes only: mint grounds, ink outlines of weight,
 * one emerald accent and a touch of blue.
 */

const INK = "#151514"
const MINT = "#dff6ec"
const MINT2 = "#bfeedb"
const GREEN = "#16a34a"
const BLUE = "#2b8cf0"
const PAPER = "#f1f2f5"
const LINE = "#cfd0d5"

/** Voice bars: a fixed, rounded set so server and client markup match. */
const BARS = [10, 18, 30, 44, 28, 52, 36, 60, 40, 26, 46, 32, 20, 38, 24, 14, 22, 12]

function Bars({ x, y, gap = 9, color = GREEN, scale = 1 }: { x: number; y: number; gap?: number; color?: string; scale?: number }) {
  return (
    <g>
      {BARS.map((h, i) => (
        <rect key={i} x={x + i * gap} y={y - (h * scale) / 2} width="4" height={h * scale} rx="2" fill={color} opacity={0.35 + (i % 4) * 0.2} />
      ))}
    </g>
  )
}

/** Right-hand panel of the sign-in pages: the customer, the voice between them, and the agent. */
export function AuthScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 300" className={className} role="img" aria-label="A customer on a call with an AI agent">
      <circle cx="260" cy="150" r="140" fill={MINT} />
      <circle cx="260" cy="150" r="104" fill="none" stroke={MINT2} strokeWidth="1.5" strokeDasharray="3 6" />
      <circle cx="260" cy="150" r="64" fill="none" stroke={MINT2} strokeWidth="1.5" />
      <Bars x={178} y={150} gap={9.4} />
      <foreignObject x="34" y="74" width="152" height="152">
        <div style={{ width: 152, height: 152, borderRadius: "50%", overflow: "hidden", boxShadow: "0 0 0 5px #fff, 0 0 0 6px #bfeedb" }}>
          <HumanAvatar />
        </div>
      </foreignObject>
      <foreignObject x="334" y="74" width="152" height="152">
        <div style={{ width: 152, height: 152, borderRadius: "50%", overflow: "hidden", boxShadow: "0 0 0 5px #fff, 0 0 0 6px #bfeedb" }}>
          <RobotAvatar />
        </div>
      </foreignObject>
      <circle cx="260" cy="150" r="22" fill={GREEN} />
      <path d="M252 143c0-1.6 1.3-3 3-3h3l2 5-2 1.5a8 8 0 0 0 4 4l1.5-2 5 2v3c0 1.7-1.4 3-3 3-8 0-13.500-5.500-13.500-13.500Z" fill="#fff" transform="translate(-2 -1)" />
    </svg>
  )
}

/** One picture per step on the landing page's "how it works" row. */
export function StepArt({ step, className }: { step: 1 | 2 | 3; className?: string }) {
  return (
    <svg viewBox="0 0 360 180" className={className} aria-hidden="true">
      <rect width="360" height="180" rx="14" fill={PAPER} stroke={LINE} />
      {step === 1 && (
        <g>
          <rect x="30" y="34" width="110" height="112" rx="14" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <rect x="44" y="52" width="82" height="10" rx="5" fill={MINT2} />
          <rect x="44" y="72" width="60" height="8" rx="4" fill={LINE} />
          <circle cx="85" cy="112" r="20" fill={GREEN} />
          <path d="M77 105c0-2 1.500-3.500 3.500-3.500h3.500l2.500 6-2.500 1.800a9 9 0 0 0 5 5l1.800-2.500 6 2.500v3.500c0 2-1.500 3.500-3.500 3.500-9 0-16-7-16-16Z" fill="#fff" />
          <path d="M150 90h60" stroke={INK} strokeWidth="1.6" strokeDasharray="4 5" />
          <path d="M204 84l8 6-8 6" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="222" y="48" width="108" height="34" rx="17" fill="#fff" stroke={LINE} />
          <circle cx="240" cy="65" r="9" fill={GREEN} />
          <rect x="256" y="60" width="56" height="9" rx="4.500" fill={LINE} />
          <rect x="222" y="98" width="108" height="34" rx="17" fill="#fff" stroke={LINE} />
          <circle cx="240" cy="115" r="9" fill={BLUE} />
          <rect x="256" y="110" width="44" height="9" rx="4.500" fill={LINE} />
        </g>
      )}
      {step === 2 && (
        <g>
          <rect x="34" y="30" width="112" height="120" rx="12" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <rect x="48" y="46" width="64" height="8" rx="4" fill={INK} />
          {[66, 82, 98, 114].map((y, i) => (
            <rect key={y} x="48" y={y} width={84 - i * 14} height="6" rx="3" fill={LINE} />
          ))}
          <rect x="52" y="22" width="112" height="120" rx="12" fill="#fff" stroke={LINE} transform="translate(0 0)" opacity="0" />
          <rect x="176" y="40" width="150" height="40" rx="12" fill="#fff" stroke={LINE} />
          <circle cx="198" cy="60" r="10" fill={MINT2} />
          <rect x="216" y="52" width="82" height="7" rx="3.500" fill={INK} />
          <rect x="216" y="64" width="56" height="6" rx="3" fill={LINE} />
          <rect x="176" y="96" width="150" height="40" rx="12" fill="#fff" stroke={LINE} />
          <rect x="190" y="112" width="122" height="5" rx="2.500" fill={LINE} />
          <circle cx="252" cy="114.500" r="8" fill={GREEN} />
        </g>
      )}
      {step === 3 && (
        <g>
          <rect x="30" y="36" width="170" height="108" rx="14" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <circle cx="54" cy="62" r="9" fill={MINT2} />
          <rect x="70" y="54" width="60" height="7" rx="3.500" fill={INK} />
          <rect x="70" y="66" width="38" height="6" rx="3" fill={LINE} />
          <Bars x={44} y={108} gap={8.200} scale={0.9} />
          <path d="M210 90h42" stroke={INK} strokeWidth="1.6" />
          <path d="M246 84l8 6-8 6" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="296" cy="78" r="22" fill={MINT2} />
          <circle cx="296" cy="72" r="8" fill={INK} />
          <path d="M280 98c3-9 29-9 32 0" fill={INK} />
          <rect x="262" y="112" width="68" height="22" rx="11" fill={GREEN} />
          <rect x="276" y="120" width="40" height="6" rx="3" fill="#fff" />
        </g>
      )}
    </svg>
  )
}

export type EmptyKind = "agents" | "calls" | "campaigns" | "phone" | "whatsapp" | "customers" | "tickets" | "generic"

/** Small picture for the top of an empty list. */
export function EmptyArt({ kind = "generic", className }: { kind?: EmptyKind; className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden="true">
      <ellipse cx="100" cy="64" rx="86" ry="50" fill={MINT} />
      {kind === "agents" && (
        <g>
          <rect x="68" y="34" width="64" height="52" rx="16" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <rect x="78" y="46" width="44" height="22" rx="11" fill={INK} />
          <circle cx="90" cy="57" r="4" fill="#22e08a" />
          <circle cx="110" cy="57" r="4" fill="#22e08a" />
          <path d="M100 34V24" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="100" cy="22" r="3.500" fill={GREEN} />
          <path d="M62 54v10M138 54v10" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M84 96h32" stroke={LINE} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {kind === "calls" && (
        <g>
          <rect x="56" y="34" width="88" height="56" rx="14" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <circle cx="74" cy="52" r="6" fill={GREEN} />
          <rect x="86" y="49" width="40" height="6" rx="3" fill={LINE} />
          <Bars x={68} y={72} gap={4.200} scale={0.45} />
        </g>
      )}
      {kind === "campaigns" && (
        <g>
          <path d="M56 70V50l62-20v60Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="44" y="50" width="14" height="20" rx="4" fill={GREEN} />
          <path d="M126 46c9 4 9 24 0 28M136 38c15 7 15 36 0 44" fill="none" stroke={GREEN} strokeWidth="2.200" strokeLinecap="round" />
          <path d="M72 70l6 22h10l-4-18" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        </g>
      )}
      {kind === "phone" && (
        <g>
          <rect x="76" y="24" width="48" height="76" rx="10" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <rect x="92" y="30" width="16" height="3" rx="1.500" fill={LINE} />
          <circle cx="100" cy="64" r="14" fill={GREEN} />
          <path d="M94 59c0-1.500 1.200-2.700 2.700-2.700h2.600l1.900 4.500-1.900 1.400a7 7 0 0 0 3.800 3.800l1.400-1.900 4.500 1.900v2.600c0 1.500-1.200 2.700-2.700 2.700-6.700 0-12.300-5.600-12.300-12.300Z" fill="#fff" />
          <path d="M134 40c8 6 8 18 0 24M142 32c13 10 13 30 0 40" fill="none" stroke={BLUE} strokeWidth="2.200" strokeLinecap="round" />
        </g>
      )}
      {kind === "whatsapp" && (
        <g>
          <rect x="50" y="32" width="70" height="38" rx="14" fill="#fff" stroke={INK} strokeWidth="1.6" />
          <path d="M62 70l-6 12 18-12Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="62" y="44" width="46" height="6" rx="3" fill={LINE} />
          <rect x="62" y="55" width="30" height="6" rx="3" fill={LINE} />
          <rect x="88" y="62" width="64" height="36" rx="14" fill={GREEN} />
          <path d="M142 98l8 10-18-10Z" fill={GREEN} />
          <rect x="100" y="73" width="40" height="6" rx="3" fill="#fff" />
          <rect x="100" y="83" width="26" height="6" rx="3" fill="#fff" opacity="0.7" />
        </g>
      )}
      {kind === "customers" && (
        <g>
          {[
            [78, MINT2],
            [100, "#fff"],
            [122, GREEN],
          ].map(([cx, fill], i) => (
            <g key={i}>
              <circle cx={cx as number} cy={i === 1 ? 52 : 60} r={i === 1 ? 17 : 14} fill={fill as string} stroke={INK} strokeWidth="1.6" />
              <circle cx={cx as number} cy={i === 1 ? 48 : 56} r="5" fill={INK} />
              <path d={`M${(cx as number) - 9} ${i === 1 ? 62 : 68}c3-8 15-8 18 0`} fill={INK} />
            </g>
          ))}
          <rect x="64" y="86" width="72" height="8" rx="4" fill="#fff" stroke={LINE} />
        </g>
      )}
      {(kind === "tickets" || kind === "generic") && (
        <g>
          <rect x="62" y="26" width="76" height="68" rx="12" fill="#fff" stroke={INK} strokeWidth="1.6" />
          {[44, 60, 76].map((y, i) => (
            <g key={y}>
              <circle cx="78" cy={y} r="5" fill={i === 0 ? GREEN : MINT2} />
              <rect x="90" y={y - 3} width={36 - i * 8} height="6" rx="3" fill={LINE} />
            </g>
          ))}
        </g>
      )}
    </svg>
  )
}
