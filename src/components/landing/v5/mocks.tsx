"use client"

/* Small drawn product screens for the landing page. Illustrations only: the numbers and names are
   examples. They take their colours from the page's --acet-* variables, so they work in both themes. */

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"
import { ArrowRight, CalendarCheck, Mic, Phone, PhoneCall, Ticket, UserPlus } from "lucide-react"
import { cn } from "@/lib/utils"
import { WhatsAppMark } from "../brand-marks"
import { LIVE_CALLS } from "./content"

export function Waves({ className }: { className?: string }) {
  return (
    <span className={cn("lp5-waves", className)} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </span>
  )
}

export function LiveDot({ className }: { className?: string }) {
  return <span className={cn("lp5-live", className)} aria-hidden />
}

export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("lp5-pill", className)}>{children}</span>
}

export function Window({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("lp5-window", className)}>
      <div className="lp5-window-bar">
        <i />
        <i />
        <i />
        <span>{title}</span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  )
}

function Row({ icon, children, end, dashed }: { icon: React.ReactNode; children: React.ReactNode; end?: React.ReactNode; dashed?: boolean }) {
  return (
    <div className={cn("lp5-row", dashed && "lp5-row-dashed")}>
      <span className="lp5-row-icon">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
      {end}
    </div>
  )
}

export function NumbersMock() {
  const rows = [
    { n: "+91 80 4718 2210", who: "Front desk agent", tag: "Your Vobiz" },
    { n: "+91 22 6911 0402", who: "Bookings agent", tag: "From CallPlus" },
  ]
  return (
    <Window title="Phone numbers" className="h-full">
      <div className="space-y-2.5">
        {rows.map((r) => (
          <Row key={r.n} icon={<Phone className="h-3.5 w-3.5" />} end={<Pill>{r.tag}</Pill>}>
            <p className="whitespace-nowrap font-medium tabular-nums">{r.n}</p>
            <p className="text-[12px] text-[var(--acet-muted)]">Answered by {r.who}</p>
          </Row>
        ))}
        <Row dashed icon={<UserPlus className="h-3.5 w-3.5" />} end={<ArrowRight className="h-4 w-4 text-[var(--acet-muted)]" />}>
          <p>Request a number</p>
        </Row>
      </div>
    </Window>
  )
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("lp5-field", className)}>
      <span>{label}</span>
      <div className="mt-1 text-[13.5px] font-medium">{children}</div>
    </div>
  )
}

export function AgentMock() {
  return (
    <Window title="Apna Salon Receptionist" className="h-full">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Language">Hindi + English</Field>
        <Field label="Voice">
          Priya <Waves className="ml-1" />
        </Field>
        <Field label="Greeting" className="sm:col-span-2">
          <span className="font-normal">Namaste! Thank you for calling Apna Salon. How may I help you today?</span>
        </Field>
        <Field label="What it knows" className="sm:col-span-2">
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {["Hair cut ₹300", "Spa ₹1,200", "Open 10 am to 8 pm", "Closed Tuesday"].map((k) => (
              <Pill key={k}>{k}</Pill>
            ))}
          </div>
        </Field>
      </div>
    </Window>
  )
}

export function TestCallMock() {
  const reduced = useReducedMotion()
  const lines = [
    { who: "caller", text: "आप क्या क्या सेवा प्रदान करते हैं?" },
    { who: "agent", text: "हम हेयर कट, कलर, स्पा, फेशियल और नेल सर्विस देते हैं। आप किस सेवा के लिए जानना चाहते हैं?", t: "reply 427 ms" },
    { who: "caller", text: "स्पा, कल दो बजे।" },
    { who: "agent", text: "ठीक है, कल दोपहर दो बजे स्पा। इसी नंबर पर पुष्टि भेज दूँ?", t: "reply 276 ms" },
  ]
  return (
    <Window title="Test call · in your browser" className="h-full">
      <div className="space-y-2.5">
        {lines.map((l, i) => (
          <motion.div
            key={i}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.25 }}
            className={cn("lp5-bubble", l.who === "agent" && "lp5-bubble-agent")}
          >
            <p lang="hi">{l.text}</p>
            {l.t && <span>{l.t}</span>}
          </motion.div>
        ))}
        <div className="flex items-center gap-2 pt-1 text-[12px] text-[var(--acet-muted)]">
          <Mic className="h-3.5 w-3.5" /> Listening <Waves />
        </div>
      </div>
    </Window>
  )
}

export function LiveCallsList({ compact }: { compact?: boolean }) {
  return (
    <div className="space-y-2">
      {LIVE_CALLS.slice(0, compact ? 3 : 4).map((c) => (
        <Row key={c.what} icon={c.live ? <LiveDot /> : <PhoneCall className="h-3.5 w-3.5" />} end={<Pill>{c.live ? "On call" : c.lang}</Pill>}>
          <p className="truncate font-medium">{c.who}</p>
          <p className="truncate text-[12px] text-[var(--acet-muted)]">{c.what}</p>
        </Row>
      ))}
    </div>
  )
}

export function LiveMock() {
  return (
    <Window title="Live calls" className="h-full">
      <LiveCallsList />
    </Window>
  )
}

/** The after-call summary the team receives. */
export function SummaryCard({ className }: { className?: string }) {
  return (
    <div className={cn("lp5-summary", className)}>
      <div className="flex items-center gap-3">
        <span className="lp5-avatar">NS</span>
        <div className="min-w-0">
          <p className="font-semibold">Neha Sharma</p>
          <p className="text-[12px] text-[var(--acet-muted)]">Incoming · 2 min 14 s · Hindi</p>
        </div>
        <span className="lp5-sentiment ml-auto">Happy</span>
      </div>
      <p className="mt-3 text-[13.5px] leading-relaxed">
        Wants a spa session tomorrow at 2 pm. Confirmed on this number. Asked about bridal packages for next month.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {["Spa booking", "Follow up: bridal", "Repeat customer"].map((t) => (
          <Pill key={t}>{t}</Pill>
        ))}
      </div>
    </div>
  )
}

/** The hero's console: live calls on the left, the latest call's summary and follow ups on the right. */
export function ConsoleMock() {
  return (
    <div className="grid h-full grid-cols-1 gap-4 p-4 text-[var(--acet-ink)] sm:p-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] font-semibold">Live calls</p>
          <span className="flex items-center gap-1.5 text-[12px] text-[var(--acet-muted)]">
            <LiveDot /> 1 on call
          </span>
        </div>
        <LiveCallsList />
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-[13px] font-semibold">Latest call</p>
        <SummaryCard />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { icon: CalendarCheck, label: "Appointment booked" },
            { icon: null, label: "WhatsApp sent" },
            { icon: Ticket, label: "Ticket closed" },
          ].map(({ icon: Icon, label }) => (
            <span key={label} className="lp5-chip">
              {Icon ? <Icon className="h-3.5 w-3.5 text-[var(--acet-brand)]" /> : <WhatsAppMark className="h-3.5 w-3.5" />}
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
