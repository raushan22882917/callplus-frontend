"use client"

import * as React from "react"
import { ArrowRight, FileText, Lock, PhoneCall, Ticket } from "lucide-react"
import { cn } from "@/lib/utils"
import { MUTED, Reveal, Section, SectionHeading, card } from "./ui"

function Card({ className, title, body, children, delay = 0 }: { className?: string; title: string; body: string; children: React.ReactNode; delay?: number }) {
  return (
    <Reveal delay={delay} className={className}>
      <article className={`${card} flex h-full min-h-[300px] flex-col justify-between gap-8 p-7`}>
        <div aria-hidden>{children}</div>
        <div>
          <h3 className="lp-head text-[26px]"><strong>{title}</strong></h3>
          <p className={`mt-2 text-[15px] leading-relaxed ${MUTED}`}>{body}</p>
        </div>
      </article>
    </Reveal>
  )
}

const Pill = ({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "green" | "ink" }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold",
      tone === "plain" && "lp-inset text-[#18181b]",
      tone === "green" && "lp-inset text-[#1c7a45]",
      tone === "ink" && "lp-key-dark text-[#f1f2f4]"
    )}
  >
    {children}
  </span>
)

export function Capabilities() {
  return (
    <Section id="capabilities">
      <Reveal>
        <SectionHeading eyebrow="Capabilities" title="Everything a call center does." />
      </Reveal>

      <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Speaks your language" body="Hears 22 Indian languages and English. Speaks English and 10 Indian languages aloud. Callers can interrupt.">
          <div className="flex h-12 items-center gap-[3px] overflow-hidden">
            {Array.from({ length: 40 }).map((_, i) => (
              <span key={i} className="w-[3px] shrink-0 rounded-full bg-[#52525b]" style={{ height: `${Math.round(14 + Math.abs(Math.sin(i * 0.55) * 30 + Math.sin(i * 0.17) * 14))}px`, opacity: Number((0.25 + (i % 7) * 0.1).toFixed(2)) }} />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {["हिन्दी", "English", "தமிழ்", "తెలుగు", "বাংলা"].map((l, i) => (
              <Pill key={l} tone={i === 1 ? "ink" : "plain"}>
                {l}
              </Pill>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] leading-5 text-[#3f3f46]">Also hears Assamese, Urdu, Nepali and nine more, answered with the nearest voice.</p>
        </Card>

        <Card delay={80} title="Follows up on WhatsApp" body="Confirmations and links, sent after the call.">
          <div className="space-y-2.5">
            <div className="w-fit max-w-[85%] lp-inset rounded-2xl rounded-bl-md px-4 py-2.5 text-[13.5px] text-[#18181b]">Can I move my visit to Friday?</div>
            <div className="ml-auto w-fit max-w-[85%] lp-key-dark rounded-2xl rounded-br-md px-4 py-2.5 text-[13.5px] text-[#f1f2f4]">Done. Friday, 11:00 AM.</div>
          </div>
        </Card>

        <Card delay={160} title="Answers from your docs" body="No guessing. It looks things up.">
          <div className="space-y-2">
            {[
              ["refund-policy.md", true],
              ["faq.txt", false],
              ["service-areas.csv", false],
            ].map(([name, hit]) => (
              <div key={String(name)} className={cn("flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px]", hit ? "lp-raised-sm" : "lp-inset")}>
                <FileText className={cn("h-4 w-4", hit ? "text-[#22a55a]" : "text-[#71717a]")} />
                <span className="font-mono text-[12.5px] text-[#0b1b2b]">{name}</span>
                {hit ? <span className="ml-auto text-[11px] font-semibold text-[#1c7a45]">match</span> : null}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Hands off to people" body="Your team rings. First to answer takes over.">
          <div className="space-y-2">
            {["Aisha", "Dev", "Meera"].map((n, i) => (
              <div key={n} className="lp-inset flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                <span className="grid h-7 w-7 place-items-center rounded-full lp-key-dark text-[11px] font-medium text-[#f1f2f4]">{n[0]}</span>
                <span className="text-[13.5px] text-[#0b1b2b]">{n}</span>
                <PhoneCall className="cp-motion ml-auto h-4 w-4 text-[#22a55a]" style={{ animation: `cp-blink 1.2s ease-in-out ${i * 0.25}s infinite` }} />
              </div>
            ))}
          </div>
        </Card>

        <Card delay={80} title="Runs follow-ups itself" body="Tickets, messages and payment links.">
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="ink">Call ended</Pill>
            <ArrowRight className="h-4 w-4 text-[#475569]" />
            <Pill>
              <Ticket className="h-3.5 w-3.5" /> Ticket
            </Pill>
            <ArrowRight className="h-4 w-4 text-[#475569]" />
            <Pill tone="green">WhatsApp</Pill>
          </div>
        </Card>

        <Card delay={160} title="Private by design" body="Isolated workspaces. Recording is off until you say so.">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full lp-key-dark text-[#f1f2f4]">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <div className="flex items-center gap-3 lp-inset rounded-full py-1.5 pl-4 pr-1.5 text-[13px] text-[#18181b]">
              Recording
              <span className="flex h-6 w-11 items-center rounded-full bg-[#c4c5ca] p-0.5">
                <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
              </span>
            </div>
          </div>
        </Card>
      </div>
    </Section>
  )
}
