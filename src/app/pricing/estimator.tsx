"use client"

/* What a month of pay-as-you-use costs: four sliders, the bill line by line, GST, and a total.
   The maths is lib/rates' estimate(), the same rate card the wallet uses. */

import * as React from "react"
import { estimate, GST, type Usage } from "@/lib/rates"

const FIELDS: { key: keyof Usage; label: string; unit: string; max: number; step: number }[] = [
  { key: "inbound", label: "Answered call minutes", unit: "min", max: 5000, step: 50 },
  { key: "outbound", label: "Outbound call minutes", unit: "min", max: 3000, step: 50 },
  { key: "whatsapp", label: "WhatsApp messages", unit: "messages", max: 10000, step: 100 },
  { key: "sms", label: "SMS", unit: "messages", max: 10000, step: 100 },
]

const money = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export function Estimator() {
  const [usage, setUsage] = React.useState<Usage>({ inbound: 600, outbound: 0, whatsapp: 800, sms: 0, email: 0 })
  const e = estimate(usage)
  const lines = e.lines.filter((l) => l.qty > 0)
  return (
    <div className="lp6-cells grid grid-cols-1 md:grid-cols-2">
      <form className="lp6-cell space-y-7" onSubmit={(ev) => ev.preventDefault()} aria-label="Your usage in a month">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={`est-${f.key}`} className="text-[14px] font-medium">
                {f.label}
              </label>
              <span className="text-[14px] tabular-nums text-[var(--l6-muted)]">
                {usage[f.key].toLocaleString("en-IN")} {f.unit}
              </span>
            </div>
            <input
              id={`est-${f.key}`}
              type="range"
              min={0}
              max={f.max}
              step={f.step}
              value={usage[f.key]}
              onChange={(ev) => setUsage((u) => ({ ...u, [f.key]: Number(ev.target.value) }))}
              className="mt-3 w-full accent-[var(--l6-brand)]"
            />
          </div>
        ))}
        <p className="text-[12.5px] leading-relaxed text-[var(--l6-muted)]">
          An estimate. Heavier use earns the lower minute rates, as larger top-ups do.
        </p>
      </form>
      <div className="lp6-cell bg-[var(--l6-card)]" aria-live="polite">
        <p className="text-[12.5px] font-medium uppercase tracking-wide text-[var(--l6-muted)]">Your month</p>
        <p className="mt-4 text-[48px] font-normal leading-none tracking-[-0.04em] tabular-nums">{money(Math.round(e.total))}</p>
        <p className="mt-2 text-[13px] text-[var(--l6-muted)]">including {Math.round(GST * 100)}% GST</p>
        {lines.length === 0 ? <p className="mt-8 text-[14px] text-[var(--l6-muted)]">Move a slider to see the bill.</p> : null}
        <dl className="mt-8 divide-y divide-dashed divide-[var(--l6-line)] text-[14px]">
          {lines.map((l) => (
            <div key={l.key} className="flex items-baseline justify-between gap-4 py-3">
              <dt>
                {l.label}
                <span className="block text-[12.5px] text-[var(--l6-muted)]">
                  {l.qty.toLocaleString("en-IN")} × {money(l.rate)}
                </span>
              </dt>
              <dd className="tabular-nums">{money(Math.round(l.amount * 100) / 100)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 py-3 text-[var(--l6-muted)]">
            <dt>GST</dt>
            <dd className="tabular-nums">{money(Math.round(e.gst * 100) / 100)}</dd>
          </div>
        </dl>
        <p className="mt-4 rounded-xl bg-[var(--l6-tint)] px-3.5 py-2.5 text-[13px] text-[var(--l6-brand)]">
          Answered calls at {money(e.tier.inbound)} a minute and outbound at {money(e.tier.outbound)} at this volume.
        </p>
      </div>
    </div>
  )
}
