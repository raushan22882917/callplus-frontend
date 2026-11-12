"use client"

import * as React from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { MUTED, Reveal, Section, SectionHeading } from "./ui"

import { TIERS, type Tier } from "@/lib/plans"

export type { Tier }
export { TIERS }

const inr = (v: number) => "₹" + v.toLocaleString("en-IN")

export function Pricing() {
  const [annual, setAnnual] = React.useState(true)

  return (
    <Section id="pricing">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <Reveal>
            <SectionHeading eyebrow="Pricing" title="Simple plans." accent="In rupees." />
          </Reveal>
          <Reveal delay={100}>
            <div role="group" aria-label="Billing period" className="lp-inset inline-flex rounded-full p-1.5 text-[13.5px]">
              {[
                { v: false, label: "Monthly" },
                { v: true, label: "Annual · 2 months free" },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={annual === o.v}
                  onClick={() => setAnnual(o.v)}
                  className={cn("rounded-full px-4 py-2.5 font-semibold transition-all", annual === o.v ? "lp-key-dark text-[#f1f2f4]" : "text-[#52525b] hover:text-[#18181b]")}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {TIERS.map((t, i) => {
            const free = t.monthly === 0
            const price = free ? 0 : annual ? Math.round(t.yearly / 12) : t.monthly
            return (
              <Reveal key={t.name} delay={i * 80}>
                <article className={cn("lp-hover flex h-full flex-col p-7", t.featured ? "lp-raised-dark text-[#f4f4f5]" : "lp-raised text-[#18181b]")}>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="lp-head text-[26px]"><strong className={t.featured ? "!text-[#fafafa]" : undefined}>{t.name}</strong></h3>
                    <span className={cn("rounded-full px-3 py-1.5 text-[11px] font-semibold", t.featured ? "lp-inset-dark text-[#7be0a3]" : "lp-inset text-[#52525b]")}>{t.tag}</span>
                  </div>

                  <p className={cn("lp-head mt-8 text-[46px] tabular-nums !leading-none", t.featured ? "!text-[#fafafa]" : "!text-[#18181b]")}>{inr(price)}</p>
                  <p className={cn("mt-2 min-h-[2.5em] text-[13px]", t.featured ? "text-[#a9aab0]" : MUTED)}>
                    {free ? "free, with no time limit" : annual ? `a month, billed ${inr(t.yearly)} a year` : "a month, billed monthly"}
                  </p>

                  <Link
                    href="/signup"
                    className={cn(
                      "lp-key mt-6 w-full",
                      t.featured ? "lp-key-on-dark" : "lp-key-dark"
                    )}
                  >
                    {t.cta}
                  </Link>

                  <ul className="mt-7 space-y-3 text-[14px]">
                    {t.features.map((f) => (
                      <li key={f} className="flex gap-3">
                        <Check className={cn("mt-0.5 h-4 w-4 shrink-0", t.featured ? "text-[#7be0a3]" : "text-[#22a55a]")} strokeWidth={2.5} />
                        <span className={t.featured ? "text-[#e4e4e7]" : "text-[#18181b]"}>{f}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            )
          })}
        </div>

        <Reveal delay={150}>
          <div className="lp-inset mt-6 flex flex-wrap items-center justify-between gap-4 px-7 py-6">
            <div>
              <p className="lp-head text-[24px]">Enterprise</p>
              <p className="mt-1 text-[14.5px] text-[#52525b]">Custom limits and single sign-on.</p>
            </div>
            <Link href="/signup" className="lp-key lp-key-sm">
              Talk to us
            </Link>
          </div>
          <p className="mt-5 text-[12.5px] text-[#52525b]">Prices exclude GST. Minutes are billed per call, rounded up.</p>
        </Reveal>
      </Section>
  )
}
