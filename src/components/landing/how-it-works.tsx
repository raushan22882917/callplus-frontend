"use client"

import * as React from "react"
import { MUTED, Reveal, Section, SectionHeading, card } from "./ui"
import { MetaMark, TwilioMark, WhatsAppMark } from "./brand-marks"

const STEPS = [
  {
    title: "Connect",
    body: "Your number and WhatsApp.",
    marks: [<TwilioMark key="t" className="h-6 w-6" />, <WhatsAppMark key="w" className="h-6 w-6" />, <MetaMark key="m" className="h-6 w-6" />],
  },
  { title: "Teach", body: "Your documents and tone.", marks: [] },
  { title: "Go live", body: "It answers. Your team steps in when needed.", marks: [] },
]

export function HowItWorks() {
  return (
    <Section id="how">
      <Reveal>
        <SectionHeading eyebrow="How it works" title="Live in" accent="one sitting." />
      </Reveal>
      <ol className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 90}>
            <li className={`${card} flex h-full min-h-[230px] flex-col p-7`}>
              <span className="lp-inset grid h-11 w-11 place-items-center text-[15px] font-bold text-[#18181b]" style={{ borderRadius: 999 }}>
                {i + 1}
              </span>
              <h3 className="lp-head mt-8 text-[30px]">
                <strong>{s.title}</strong>
              </h3>
              <p className={`mt-3 text-[15.5px] leading-relaxed ${MUTED}`}>{s.body}</p>
              {s.marks.length > 0 && <div className="mt-auto flex items-center gap-4 pt-7">{s.marks}</div>}
            </li>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}
