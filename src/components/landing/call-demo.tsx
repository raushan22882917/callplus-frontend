"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, Bot, Check, Pause, Phone, PhoneForwarded, Play, RotateCcw, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { Reveal, Section, SectionHeading, ctaPrimary } from "./ui"

/* ────────────────────────────────────────────────────────────────────
   A scripted, clearly-labelled simulation of a real call: a human caller
   talks to the AI agent, the agent runs tools, and (in one scenario) hands
   the call to a person. Tool names are the platform's real tool names.
   ──────────────────────────────────────────────────────────────────── */

type Step =
  | { kind: "caller" | "ai"; text: string }
  | { kind: "tool"; name: string; detail: string }
  | { kind: "handoff"; agent: string }

interface Scenario {
  id: string
  tab: string
  blurb: string
  language: string
  number: string
  steps: Step[]
}

const SCENARIOS: Scenario[] = [
  {
    id: "book",
    tab: "Book a visit",
    blurb: "A caller in Hindi and English books a slot. Confirmation lands on WhatsApp.",
    language: "Hindi · English",
    number: "+91 98•• ••4210",
    steps: [
      { kind: "caller", text: "Namaste, mujhe kal subah service ke liye ek slot chahiye." },
      { kind: "tool", name: "check_availability", detail: "Tomorrow · 3 open slots" },
      { kind: "ai", text: "Namaste! Zaroor. Kal subah 10 baje ka slot khaali hai. Kya main book kar doon?" },
      { kind: "caller", text: "Haan, 10 baje theek rahega." },
      { kind: "tool", name: "book_appointment", detail: "Tomorrow, 10:00 AM · confirmed" },
      { kind: "tool", name: "send_whatsapp_message", detail: "Confirmation sent" },
      { kind: "ai", text: "Ho gaya. Kal subah 10 baje ka slot book hai, aur confirmation WhatsApp par bhej diya hai. Kuch aur madad?" },
    ],
  },
  {
    id: "answer",
    tab: "Answer a question",
    blurb: "The agent answers from your own knowledge base instead of guessing, then opens a ticket.",
    language: "English",
    number: "+91 99•• ••1873",
    steps: [
      { kind: "caller", text: "What's your refund window if the device stops working?" },
      { kind: "tool", name: "search_knowledge_base", detail: "Refund policy · 1 passage" },
      { kind: "ai", text: "You can request a refund within 30 days of purchase. Shall I start one for you?" },
      { kind: "caller", text: "Yes, please." },
      { kind: "tool", name: "create_ticket", detail: "TK-4829 · refund request" },
      { kind: "tool", name: "send_whatsapp_message", detail: "Ticket details sent" },
      { kind: "ai", text: "Done. I've opened ticket TK-4829 and sent the details to your WhatsApp. Anything else?" },
    ],
  },
  {
    id: "handoff",
    tab: "Hand off to a human",
    blurb: "When it matters, the call moves to a person, with the context already captured.",
    language: "English",
    number: "+91 97•• ••5502",
    steps: [
      { kind: "caller", text: "I was charged twice this month and I'd like to speak to someone." },
      { kind: "tool", name: "get_customer", detail: "Account found · 2 charges on 14 Oct" },
      { kind: "ai", text: "I'm sorry about that. I can see both charges. I'll connect you with a teammate right now and share everything we've covered." },
      { kind: "tool", name: "create_ticket", detail: "Priority high · billing" },
      { kind: "handoff", agent: "Aisha" },
    ],
  },
]

const WORD_MS = { caller: 210, ai: 120 }

/* ── pieces ──────────────────────────────────────────────────────────── */

function Wave({ active, tone }: { active: boolean; tone: "ink" | "green" }) {
  return (
    <div className="flex h-8 min-w-0 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden>
      {Array.from({ length: 40 }).map((_, i) => (
        <span
          key={i}
          className={cn("h-full w-[3px] shrink-0 origin-center rounded-full", tone === "ink" ? "bg-[#52525b]" : "bg-[#22a55a]", active ? "cp-motion" : "opacity-25")}
          style={
            active
              ? { animation: `cp-wave ${700 + ((i * 37) % 5) * 110}ms ease-in-out ${-((i * 61) % 700)}ms infinite` }
              : { transform: `scaleY(${0.16 + ((i * 7) % 5) * 0.045})` }
          }
        />
      ))}
    </div>
  )
}

function Lane({ label, icon, active, tone }: { label: string; icon: React.ReactNode; active: boolean; tone: "ink" | "green" }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex w-[92px] shrink-0 items-center gap-2 text-[12px] font-medium text-[#52525b]">
        <span className={cn("grid h-8 w-8 place-items-center rounded-full transition-colors", active ? "lp-key-dark text-[#7be0a3]" : "lp-inset text-[#52525b]")}>{icon}</span>
        {label}
      </div>
      <Wave active={active} tone={tone} />
    </div>
  )
}

function ToolChip({ name, detail, done }: { name: string; detail: string; done: boolean }) {
  return (
    <div className="mx-auto flex w-fit max-w-full items-center gap-2.5 lp-inset rounded-full py-1.5 pl-2.5 pr-3.5 font-mono text-[11.5px] text-[#18181b]">
      {done ? (
        <span className="grid h-4 w-4 place-items-center rounded-full bg-[#22a55a] text-white">
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      ) : (
        <span className="cp-motion lp-led h-2 w-2 rounded-full" style={{ animation: "cp-blink 0.9s ease-in-out infinite" }} />
      )}
      <span className="font-medium">{name}</span>
      <span className="hidden text-[#52525b] sm:inline">{done ? detail : "running…"}</span>
    </div>
  )
}

function HandoffCard({ agent, connected }: { agent: string; connected: boolean }) {
  return (
    <div className="mx-auto flex w-full max-w-[420px] items-center gap-4 lp-inset p-4">
      <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#22a55a] text-white">
        {!connected && (
          <>
            <span className="cp-motion absolute inset-0 rounded-full border border-[#22a55a]" style={{ animation: "cp-ring 1.6s ease-out infinite" }} />
            <span className="cp-motion absolute inset-0 rounded-full border border-[#22a55a]" style={{ animation: "cp-ring 1.6s ease-out 0.8s infinite" }} />
          </>
        )}
        <PhoneForwarded className="h-[18px] w-[18px]" />
      </div>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold text-[#18181b]">{connected ? `${agent} joined the call` : "Ringing your team…"}</p>
        <p className="text-[12.5px] leading-snug text-[#52525b]">
          {connected ? "Full transcript and ticket shared. The AI steps back." : "3 teammates are being rung at once. First to answer takes it."}
        </p>
      </div>
    </div>
  )
}

/* ── component ───────────────────────────────────────────────────────── */

export function CallDemo() {
  const [scenarioId, setScenarioId] = React.useState(SCENARIOS[0].id)
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]
  const steps = scenario.steps

  const [step, setStep] = React.useState(0)
  const [phase, setPhase] = React.useState(0) // words revealed (speech) or 0/1/2 (tool, handoff)
  const [playing, setPlaying] = React.useState(false)
  const [seconds, setSeconds] = React.useState(0)
  const [reduced, setReduced] = React.useState(false)

  const rootRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const autoStarted = React.useRef(false)

  const finished = step >= steps.length
  const current = steps[step]

  const reset = React.useCallback(() => {
    setStep(0)
    setPhase(0)
    setSeconds(0)
  }, [])

  // reduced motion: show the whole conversation, no animation
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.("change", on)
    return () => mq.removeEventListener?.("change", on)
  }, [])

  // begin when the demo scrolls into view (once)
  React.useEffect(() => {
    const el = rootRef.current
    if (!el || reduced) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !autoStarted.current) {
          autoStarted.current = true
          setPlaying(true)
        }
      },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  // the script driver
  React.useEffect(() => {
    if (!playing || reduced) return
    if (!current) {
      setPlaying(false)
      return
    }
    let delay: number
    let advance: () => void
    const next = () => {
      setStep((s) => s + 1)
      setPhase(0)
    }
    if (current.kind === "caller" || current.kind === "ai") {
      const total = current.text.split(" ").length
      if (phase < total) {
        delay = phase === 0 ? 450 : WORD_MS[current.kind]
        advance = () => setPhase((p) => p + 1)
      } else {
        delay = 600
        advance = next
      }
    } else if (current.kind === "tool") {
      if (phase < 1) {
        delay = 750
        advance = () => setPhase(1)
      } else {
        delay = 500
        advance = next
      }
    } else if (phase < 1) {
      delay = 2400
      advance = () => setPhase(1)
    } else {
      delay = 2200
      advance = next
    }
    const t = window.setTimeout(advance, delay)
    return () => window.clearTimeout(t)
  }, [playing, step, phase, current, reduced])

  // call timer
  React.useEffect(() => {
    if (!playing || reduced) return
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [playing, reduced])

  // keep the newest line in view
  React.useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced ? "auto" : "smooth" })
  }, [step, phase, reduced])

  const choose = (id: string) => {
    if (id === scenarioId) return
    setScenarioId(id)
    reset()
    setPlaying(!reduced)
    autoStarted.current = true
  }

  const toggle = () => {
    if (finished) {
      reset()
      setPlaying(true)
    } else setPlaying((p) => !p)
  }

  const speaker = playing && current && (current.kind === "caller" || current.kind === "ai") && phase < current.text.split(" ").length ? current.kind : null
  const shownSteps = reduced ? steps.length : Math.min(step + 1, steps.length)
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0")
  const ss = String(seconds % 60).padStart(2, "0")
  const live = !finished && !reduced
  const handedOver = steps.some((s) => s.kind === "handoff")

  return (
    <Section id="demo">
      <div>
        <div ref={rootRef} className="grid min-w-0 grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.35fr)] lg:gap-16">
          {/* left: story + scenario picker */}
          <div className="min-w-0">
            <Reveal>
              <SectionHeading eyebrow="Live call" title="Hear it" accent="work." />
            </Reveal>

            <Reveal delay={120}>
              <div role="tablist" aria-label="Call scenarios" className="mt-8 flex flex-col gap-2">
                {SCENARIOS.map((s) => {
                  const active = s.id === scenarioId
                  return (
                    <button
                      key={s.id}
                      role="tab"
                      aria-selected={active}
                      onClick={() => choose(s.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-[16px] font-semibold transition-all",
                        active ? "lp-pressed text-[#18181b]" : "lp-raised-sm text-[#18181b]"
                      )}
                    >
                      {s.tab}
                      <ArrowRight className={cn("h-4 w-4 shrink-0 transition-opacity", active ? "opacity-100" : "opacity-0")} />
                    </button>
                  )
                })}
              </div>
            </Reveal>

            <Reveal delay={200}>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link href="/signup" className={ctaPrimary}>
                  Try it free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-[12.5px] text-[#52525b]">Simulated</span>
              </div>
            </Reveal>
          </div>

          {/* right: the call */}
          <Reveal delay={150}>
            <div className="lp-raised w-full min-w-0 max-w-full overflow-hidden">
              {/* status bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e4e7] px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="relative grid h-10 w-10 place-items-center rounded-full lp-key-dark text-[#f1f2f4]">
                    <Phone className="h-4 w-4" />
                    {live && <span className="absolute -right-0.5 -top-0.5 lp-led h-2.5 w-2.5 rounded-full" />}
                  </span>
                  <div className="leading-tight">
                    <p className="text-[14px] font-semibold text-[#18181b]">{scenario.number}</p>
                    <p className="text-[12px] text-[#52525b]">
                      {live ? "Inbound · live" : finished ? (handedOver ? "Handed to a human" : "Call ended") : "Ready"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[12px] text-[#52525b]">
                  <span className="lp-inset rounded-full px-3 py-1">{scenario.language}</span>
                  <span className="lp-inset rounded-full px-3 py-1 font-mono tabular-nums text-[#18181b]">
                    {mm}:{ss}
                  </span>
                </div>
              </div>

              {/* voice lanes */}
              <div className="space-y-3 border-b border-[#e4e4e7] px-6 py-4">
                <Lane label="Caller" icon={<User className="h-3.5 w-3.5" />} active={speaker === "caller"} tone="ink" />
                <Lane label="AI agent" icon={<Bot className="h-3.5 w-3.5" />} active={speaker === "ai"} tone="green" />
              </div>

              {/* transcript */}
              <div
                ref={scrollRef}
                aria-label={`Transcript of the "${scenario.tab}" call`}
                className="h-[360px] space-y-3.5 overflow-y-auto scroll-smooth px-5 py-5 sm:h-[400px]"
              >
                {steps.slice(0, shownSteps).map((s, i) => {
                  const active = !reduced && i === step
                  if (s.kind === "tool") {
                    return <ToolChip key={`${scenario.id}-${i}`} name={s.name} detail={s.detail} done={reduced || !active || phase >= 1} />
                  }
                  if (s.kind === "handoff") {
                    return <HandoffCard key={`${scenario.id}-${i}`} agent={s.agent} connected={reduced || !active || phase >= 1} />
                  }
                  const words = s.text.split(" ")
                  const visible = active ? words.slice(0, phase).join(" ") : s.text
                  const isAi = s.kind === "ai"
                  return (
                    <div key={`${scenario.id}-${i}`} className={cn("flex", isAi ? "justify-end" : "justify-start")}>
                      <div className="max-w-[86%]">
                        <p className={cn("mb-1 px-1 text-[11px] font-medium uppercase tracking-[0.1em] text-[#52525b]", isAi && "text-right")}>{isAi ? "AI agent" : "Caller"}</p>
                        <p
                          className={cn(
                            "rounded-2xl px-4 py-3 text-[15px] leading-relaxed",
                            isAi ? "lp-key-dark rounded-br-md text-[#f1f2f4]" : "lp-inset rounded-bl-md text-[#18181b]"
                          )}
                        >
                          {visible}
                          {active && phase < words.length && <span className="cp-motion ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-current" style={{ animation: "cp-blink 0.8s steps(2) infinite" }} />}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* controls */}
              <div className="flex items-center justify-between gap-3 border-t border-[#e4e4e7] px-6 py-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggle}
                    disabled={reduced}
                    aria-label={finished ? "Replay the call" : playing ? "Pause the call" : "Play the call"}
                    className="lp-key lp-key-dark lp-key-round !h-10 !w-10 disabled:opacity-40"
                  >
                    {finished ? <RotateCcw className="h-4 w-4" /> : playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-px" />}
                  </button>
                  <span className="text-[12.5px] text-[#52525b]">{finished ? "Call complete" : playing ? "Live demo" : "Paused"}</span>
                </div>
                <span className="font-mono text-[11.5px] text-[#52525b]">{steps.filter((s) => s.kind === "tool").length} tool calls</span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  )
}
