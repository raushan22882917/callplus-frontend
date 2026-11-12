"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Reveal, Section, SectionHeading } from "./ui"

/** CallPlus's per-minute rate above the Growth plan's included minutes (see Pricing). */
const AI_RATE_PER_MIN = 3.8

const inr = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.max(0, Math.round(v)))

function Slider({ id, label, hint, value, min, max, step, format, onChange }: { id: string; label: string; hint?: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[14px] font-semibold text-[#18181b]">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-[14px] tabular-nums text-[#18181b]">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lp-range mt-4 w-full cursor-pointer"
      />
      {hint ? <p className="mt-1.5 text-[12px] text-[#475569]">{hint}</p> : null}
    </div>
  )
}

export function RoiEstimator() {
  const [calls, setCalls] = React.useState(15000)
  const [minutes, setMinutes] = React.useState(4)
  const [hourly, setHourly] = React.useState(250)
  const [occupancy, setOccupancy] = React.useState(60)
  const [containment, setContainment] = React.useState(60)

  const totalMinutes = calls * minutes
  // a paid agent-hour only yields `occupancy` of talk time
  const humanPerMin = hourly / 60 / (occupancy / 100)
  const baseline = totalMinutes * humanPerMin
  const aiMinutes = totalMinutes * (containment / 100)
  const withCallPlus = aiMinutes * AI_RATE_PER_MIN + (totalMinutes - aiMinutes) * humanPerMin
  const saving = baseline - withCallPlus
  const savingPct = baseline > 0 ? (saving / baseline) * 100 : 0
  const hoursBack = Math.round(aiMinutes / 60 / (occupancy / 100))
  const barB = 100
  const barW = baseline > 0 ? Math.max(4, (withCallPlus / baseline) * 100) : 0

  return (
    <Section id="roi">
        <Reveal>
          <SectionHeading eyebrow="Savings" title="What it could" accent="save you." />
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Reveal>
            <div className="lp-raised space-y-8 p-7 sm:p-9">
              <Slider id="roi-calls" label="Calls per month" value={calls} min={1000} max={100000} step={500} format={(v) => v.toLocaleString("en-IN")} onChange={setCalls} />
              <Slider id="roi-min" label="Average call length" value={minutes} min={1} max={15} step={1} format={(v) => `${v} min`} onChange={setMinutes} />
              <Slider id="roi-hourly" label="Cost of a human agent per hour" hint="Salary plus overheads, in ₹." value={hourly} min={100} max={600} step={10} format={(v) => `₹${v}`} onChange={setHourly} />
              <Slider id="roi-occ" label="Agent occupancy" hint="Share of a paid hour an agent is actually on a call." value={occupancy} min={30} max={90} step={5} format={(v) => `${v}%`} onChange={setOccupancy} />
              <Slider id="roi-contain" label="Calls the AI resolves alone" hint="The rest still go to your team." value={containment} min={10} max={95} step={5} format={(v) => `${v}%`} onChange={setContainment} />
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="lp-raised-dark flex h-full flex-col justify-between p-7 text-[#f4f4f5] sm:p-9">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#a1a1aa]">Estimated monthly saving</p>
                <p className="mt-3 lp-head !text-[#f1f2f4] text-[clamp(44px,6vw,76px)] !leading-none tabular-nums">{inr(saving)}</p>
                <p className="mt-4 text-[15px] text-[#a9aab0]">
                  {saving > 0 ? (
                    <>
                      About <span className="text-[#7be0a3]">{Math.round(savingPct)}%</span> less than an all-human team, and roughly {hoursBack.toLocaleString("en-IN")} agent-hours handed back each month.
                    </>
                  ) : (
                    "At these numbers it doesn't pay for itself yet."
                  )}
                </p>
              </div>

              <div className="mt-8 space-y-5">
                {[
                  { label: "All-human team", value: baseline, w: barB, tone: "bg-[#e4e4e7]" },
                  { label: "With CallPlus", value: withCallPlus, w: barW, tone: "bg-[#7be0a3]" },
                ].map((r) => (
                  <div key={r.label}>
                    <div className="mb-2 flex items-baseline justify-between text-[13.5px]">
                      <span className="text-[#a9aab0]">{r.label}</span>
                      <span className="font-mono tabular-nums">{inr(r.value)}</span>
                    </div>
                    <div className="lp-inset-dark h-3 overflow-hidden rounded-full">
                      <div className={cn("h-full rounded-full transition-[width] duration-500", r.tone)} style={{ width: `${r.w}%` }} />
                    </div>
                  </div>
                ))}
                <p className="pt-2 text-[12px] leading-relaxed text-[#a1a1aa]">
                  Estimate only. AI minutes at ₹{AI_RATE_PER_MIN.toFixed(2)}/min.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </Section>
  )
}
