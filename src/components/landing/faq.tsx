"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { Reveal, Section, SectionHeading } from "./ui"

const FAQS = [
  { q: "Can callers interrupt it?", a: "Yes. It stops, listens and answers, like a person would." },
  { q: "Do we need to buy numbers from you?", a: "No. Bring your own Twilio account, or get a number in the dashboard." },
  { q: "What if the AI can't solve it?", a: "Your team's phones ring. The first to answer gets the full transcript." },
  { q: "How does it know our business?", a: "You upload your FAQs and policies. It answers from them." },
  { q: "Is our data private?", a: "Every workspace is isolated. Call recording is off until you turn it on." },
]

export function Faq() {
  return (
    <Section id="faq" dark>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-20">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Before you" accent="start." />
        </Reveal>
        <Reveal delay={100}>
          <div className="space-y-4">
            {FAQS.map((f) => (
              <details key={f.q} className="lp-raised-dark lp-hover group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-left [&::-webkit-details-marker]:hidden">
                  <span className="text-[17px] font-medium text-[#f4f4f5]">{f.q}</span>
                  <span className="lp-inset-dark grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#d4d4d8] transition group-open:rotate-45">
                    <Plus className="h-4 w-4" />
                  </span>
                </summary>
                <p className="max-w-2xl px-6 pb-6 pr-14 text-[15px] leading-relaxed text-[#a9aab0]">{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
