"use client"

/**
 * Pay-as-you-go price slider: drag to the minutes and messages you expect in a month and see
 * the per-minute rate, the monthly cost and the top-up band. Rates come from lib/rates.ts,
 * the same numbers the wallet charges (apps/api wallet.py).
 */
import * as React from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { estimate, MESSAGE_RATES, MINUTE_TIERS } from "@/lib/rates"
import { cn } from "@/lib/utils"

const MINUTE_STOPS = [30, 60, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000]
const WHATSAPP_STOPS = [0, 50, 100, 250, 500, 1000, 2000, 3000, 5000, 7500, 10000, 25000]

const money = (v: number, digits = 0) =>
  "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })
const rate = (v: number) => money(v, 2)

function Slider({
  id,
  label,
  stops,
  index,
  onChange,
  unit,
}: {
  id: string
  label: string
  stops: number[]
  index: number
  onChange: (i: number) => void
  unit: string
}) {
  const pct = (index / (stops.length - 1)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13.5px] text-[var(--l6-muted)]">
          {label}
        </label>
        <output htmlFor={id} className="text-[22px] font-normal tracking-[-0.03em] tabular-nums">
          {stops[index].toLocaleString("en-IN")} <span className="text-[13px] text-[var(--l6-muted)]">{unit}</span>
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={stops.length - 1}
        step={1}
        value={index}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${stops[index].toLocaleString("en-IN")} ${unit}`}
        className="lp6-range mt-3 w-full"
        style={{ "--fill": `${pct}%` } as React.CSSProperties}
      />
      <div className="mt-1 flex justify-between text-[11.5px] text-[var(--l6-muted)] tabular-nums">
        <span>{stops[0].toLocaleString("en-IN")}</span>
        <span>{stops[stops.length - 1].toLocaleString("en-IN")}</span>
      </div>
    </div>
  )
}

export function PriceSlider({ signedIn }: { signedIn: boolean }) {
  const [outbound, setOutbound] = React.useState(false)
  const [minutes, setMinutes] = React.useState(MINUTE_STOPS.indexOf(500))
  const [messages, setMessages] = React.useState(WHATSAPP_STOPS.indexOf(500))

  const mins = MINUTE_STOPS[minutes]
  const wa = WHATSAPP_STOPS[messages]
  const est = estimate({ inbound: outbound ? 0 : mins, outbound: outbound ? mins : 0, whatsapp: wa, sms: 0, email: 0 })
  const perMinute = outbound ? est.tier.outbound : est.tier.inbound
  const callCost = mins * perMinute

  return (
    <div className="lp6-cells grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="lp6-cell flex flex-col gap-8">
        <div role="group" aria-label="Call type" className="lp6-toggle self-start">
          {[
            { v: false, label: "Answered calls" },
            { v: true, label: "Outbound calls" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={outbound === o.v}
              onClick={() => setOutbound(o.v)}
              className={cn(
                "rounded-full px-4 py-2 text-[13px] font-medium transition-colors",
                outbound === o.v ? "bg-white text-[var(--l6-ink)] shadow-sm" : "text-[var(--l6-muted)]",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        <Slider id="ps-minutes" label="Call minutes a month" stops={MINUTE_STOPS} index={minutes} onChange={setMinutes} unit="min" />
        <Slider id="ps-whatsapp" label="WhatsApp messages a month" stops={WHATSAPP_STOPS} index={messages} onChange={setMessages} unit="msgs" />

        <div>
          <p className="text-[13px] text-[var(--l6-muted)]">Per-minute rate by top-up size</p>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Top-up bands">
            {MINUTE_TIERS.map((t) => {
              const on = t.from === est.tier.from
              return (
                <li
                  key={t.from}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "rounded-xl px-3 py-2.5 text-[12.5px] shadow-[0_0_0_1px_var(--l6-line)] transition-colors",
                    on ? "bg-[var(--l6-ink)] text-white shadow-none" : "bg-white text-[var(--l6-muted)]",
                  )}
                >
                  <p className="tabular-nums">From {money(t.from)}</p>
                  <p className={cn("mt-0.5 text-[15px] tabular-nums", on ? "text-white" : "text-[var(--l6-ink)]")}>
                    {rate(outbound ? t.outbound : t.inbound)}/min
                  </p>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div className="lp6-cell lp6-plan-featured flex flex-col" aria-live="polite">
        <p className="text-[13px] text-[var(--l6-muted)]">Your monthly cost</p>
        <p className="mt-3 text-[48px] font-normal leading-none tracking-[-0.04em] tabular-nums">{money(est.subtotal)}</p>
        <p className="mt-2 text-[12.5px] text-[var(--l6-muted)]">
          plus 18% GST · {money(est.total)} in all
        </p>

        <dl className="mt-6 space-y-2.5 text-[13.5px]">
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--l6-muted)]">
              {mins.toLocaleString("en-IN")} min × {rate(perMinute)}
            </dt>
            <dd className="tabular-nums">{money(callCost)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--l6-muted)]">
              {wa.toLocaleString("en-IN")} WhatsApp × {rate(MESSAGE_RATES.whatsapp)}
            </dt>
            <dd className="tabular-nums">{money(wa * MESSAGE_RATES.whatsapp)}</dd>
          </div>
        </dl>

        <ul className="mt-6 space-y-2 text-[13px]">
          {["No monthly fee, no plan to pick", "Wallet balance never expires", "Billed per started minute", "10 free AI minutes to start, no card"].map((f) => (
            <li key={f} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--l6-brand)]" strokeWidth={2.5} aria-hidden /> {f}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          <Link href={signedIn ? "/billing" : "/signup"} className="lp6-btn w-full justify-center">
            {signedIn ? "Top up your wallet" : "Start free"}
          </Link>
        </div>
      </div>
    </div>
  )
}
