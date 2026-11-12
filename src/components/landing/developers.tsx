"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, KeyRound, Workflow } from "lucide-react"
import { InteractiveTerminal } from "@/components/ui/interactive-terminal"
import { ClaudeMark } from "./brand-marks"
import { Reveal, Section, SectionHeading, ctaPrimary } from "./ui"

const POINTS = [
  { icon: <KeyRound className="h-5 w-5" />, label: "Scoped API keys" },
  { icon: <ClaudeMark className="h-5 w-5" />, label: "MCP for Claude" },
  { icon: <Workflow className="h-5 w-5" />, label: "Event workflows" },
]

export function Developers() {
  return (
    <Section id="developers">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div className="min-w-0">
          <Reveal>
            <SectionHeading eyebrow="Developers" title="Everything is an API." />
          </Reveal>
          <Reveal delay={100}>
            <ul className="mt-8 flex flex-wrap gap-3">
              {POINTS.map((p) => (
                <li key={p.label} className="lp-raised-sm lp-hover flex items-center gap-2.5 py-2.5 pl-3.5 pr-5 text-[14px] font-semibold text-[#18181b]">
                  <span className="text-[#52525b]">{p.icon}</span>
                  {p.label}
                </li>
              ))}
            </ul>
            <Link href="/docs" className={`${ctaPrimary} mt-9`}>
              API docs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={150}>
          <InteractiveTerminal />
        </Reveal>
      </div>
    </Section>
  )
}
