/* Pieces shared by /ai-agents and /ai-agents/[slug]: the agent art card and the call transcript. */

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Agent } from "@/components/landing/v5/content"
import { Window } from "@/components/landing/v6/mocks"
import type { Line } from "@/lib/ai-agents"
import { cn } from "@/lib/utils"

export function AgentArt({ agent, className }: { agent: Agent; className?: string }) {
  return (
    <div className={cn("lp6-agent-art", className)} style={{ ["--tint" as string]: agent.tint }} aria-hidden>
      <span className="lp6-agent-icon">
        <agent.icon className="h-5 w-5" />
      </span>
      <span className="lp6-agent-bubble">
        <span className="lp6-bars lp6-bars-sm">
          <i />
          <i />
          <i />
          <i />
        </span>
        “{agent.line}”
      </span>
      {agent.badge ? <span className="lp6-agent-badge">{agent.badge}</span> : null}
    </div>
  )
}

export function AgentCard({ agent, slug, heading }: { agent: Agent; slug: string; heading: string }) {
  return (
    <li className="lp6-agent relative flex flex-col">
      <AgentArt agent={agent} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[17px] font-medium">
          <Link href={`/ai-agents/${slug}`} className="after:absolute after:inset-0 hover:underline">
            {agent.role}
          </Link>
        </h3>
        <p className="mt-0.5 text-[13px] text-[var(--l6-brand)]">{heading}</p>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--l6-muted)]">{agent.does}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {agent.tags.map((t) => (
            <span key={t} className="lp6-tag">
              {t}
            </span>
          ))}
        </div>
        <span className="mt-auto flex items-center gap-1 pt-5 text-[13.5px] font-medium" aria-hidden>
          See the agent <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </li>
  )
}

export function Transcript({ lines, title }: { lines: Line[]; title: string }) {
  return (
    <Window title={title}>
      <ol className="space-y-3">
        {lines.map((l, i) => (
          <li key={i} className={cn("flex", l.who === "agent" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[86%] rounded-2xl px-3.5 py-2.5", l.who === "agent" ? "rounded-br-md bg-[var(--l6-ink)] text-white" : "rounded-bl-md bg-white shadow-[0_0_0_1px_var(--l6-line)]")}>
              <p className={cn("text-[10.5px] font-medium uppercase tracking-wide", l.who === "agent" ? "text-white/55" : "text-[var(--l6-muted)]")}>
                {l.who === "agent" ? "AI agent" : "Caller"}
              </p>
              <p lang={l.lang} className="mt-0.5 text-[14px] leading-snug">
                {l.text}
              </p>
              {l.gloss ? <p className={cn("mt-1 text-[12px] italic leading-snug", l.who === "agent" ? "text-white/60" : "text-[var(--l6-muted)]")}>{l.gloss}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </Window>
  )
}
