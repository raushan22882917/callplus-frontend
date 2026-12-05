/* App windows drawn in HTML for the v6 landing: what CallPlus shows while it works. Every name, number
   and time here is an illustration, and every window says "Example" in its title bar. */

import * as React from "react"
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  Clock,
  Headphones,
  LayoutGrid,
  MessageCircle,
  PhoneCall,
  PhoneForwarded,
  PhoneIncoming,
  Settings,
  Sparkles,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { LIVE_CALLS } from "../v5/content"

export function Window({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("lp6-window", className)}>
      <div className="lp6-window-bar">
        <span className="flex gap-1.5" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <span className="truncate">{title}</span>
        <span className="lp6-example">Example</span>
      </div>
      <div className="lp6-window-body">{children}</div>
    </div>
  )
}

const AVATAR_TINTS = ["#2b84ff", "#ec4899", "#f59e0b", "#10b981", "#8b5cf6", "#06b6d4"]

export function Avatar({ name, i = 0, size = 28 }: { name: string; i?: number; size?: number }) {
  const initials = name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white"
      style={{ width: size, height: size, background: AVATAR_TINTS[i % AVATAR_TINTS.length] }}
      aria-hidden
    >
      {initials || "+"}
    </span>
  )
}

type Tone = "green" | "blue" | "amber" | "violet" | "gray"
export function Status({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={cn("lp6-status", `lp6-status-${tone}`)}>{children}</span>
}

/* 1. Answer every call: today's calls and the AI summary of the one selected. */
const CALLS: { who: string; lang: string; what: string; tone: Tone; outcome: string; dur: string }[] = [
  { who: "Neha Sharma", lang: "Hindi", what: "Spa booking", tone: "green", outcome: "Booked", dur: "2:14" },
  { who: "Ravi Kumar", lang: "Tamil", what: "Table for 4", tone: "green", outcome: "Booked", dur: "1:38" },
  { who: "Priya Nair", lang: "English", what: "Price of hair colour", tone: "blue", outcome: "Answered", dur: "0:52" },
  { who: "Arjun Mehta", lang: "Hinglish", what: "Wants a call at 11", tone: "amber", outcome: "Callback", dur: "0:41" },
  { who: "Meera Patil", lang: "Marathi", what: "Refund question", tone: "violet", outcome: "To team", dur: "1:20" },
]

export function CallsMock() {
  return (
    <Window title="Calls · Today">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-xl border border-[var(--l6-line)] bg-white">
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] gap-2 border-b border-[var(--l6-line)] px-3 py-2 text-[10.5px] font-medium uppercase tracking-wide text-[var(--l6-muted)]">
            <span>Caller</span>
            <span>Result</span>
            <span>Time</span>
          </div>
          {CALLS.map((c, i) => (
            <div key={c.who} className={cn("grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-[12.5px]", i === 0 && "bg-[var(--l6-tint)]", i > 0 && "border-t border-[var(--l6-line)]")}>
              <span className="flex min-w-0 items-center gap-2">
                <Avatar name={c.who} i={i} size={24} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.who}</span>
                  <span className="block truncate text-[11px] text-[var(--l6-muted)]">
                    {c.lang} · {c.what}
                  </span>
                </span>
              </span>
              <span>
                <Status tone={c.tone}>{c.outcome}</Status>
              </span>
              <span className="tabular-nums text-[11.5px] text-[var(--l6-muted)]">{c.dur}</span>
            </div>
          ))}
        </div>
        <SummaryCard />
      </div>
    </Window>
  )
}

export function SummaryCard({ className }: { className?: string }) {
  return (
    <div className={cn("lp6-ai-card", className)}>
      <p className="flex items-center gap-1.5 text-[11.5px] font-semibold">
        <Sparkles className="h-3.5 w-3.5 text-[var(--l6-brand)]" aria-hidden /> AI summary
      </p>
      <p className="mt-2 text-[12.5px] leading-relaxed">
        Neha asked for a spa slot this weekend. Booked <b>Saturday, 2 pm</b> with Anita, and sent the WhatsApp confirmation.
      </p>
      <ul className="mt-3 space-y-1.5 text-[11.5px] text-[var(--l6-muted)]">
        {["Language: Hindi", "Booking saved to the calendar", "Reminder set for Friday 6 pm"].map((l) => (
          <li key={l} className="flex items-center gap-1.5">
            <Check className="h-3 w-3 text-[#10b981]" strokeWidth={3} aria-hidden /> {l}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="lp6-mini-btn lp6-mini-btn-dark">Play recording</span>
        <span className="lp6-mini-btn">Open transcript</span>
      </div>
    </div>
  )
}

/* 2. Book appointments: a day of slots, one just booked by the AI. */
const SLOTS = [
  { t: "10:00", who: "Kavya · Haircut", state: "taken" },
  { t: "11:00", who: "Free", state: "free" },
  { t: "12:00", who: "Rohan · Beard trim", state: "taken" },
  { t: "1:00", who: "Lunch", state: "off" },
  { t: "2:00", who: "Neha · Spa", state: "new" },
  { t: "3:00", who: "Free", state: "free" },
  { t: "4:00", who: "Ishaan · Facial", state: "taken" },
] as const

export function BookingMock() {
  return (
    <Window title="Appointments · Saturday">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <ol className="space-y-1.5">
          {SLOTS.map((s) => (
            <li
              key={s.t}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3 py-2 text-[12.5px]",
                s.state === "new" ? "lp6-slot-new" : s.state === "free" ? "border-dashed border-[var(--l6-line-strong)] text-[var(--l6-muted)]" : "border-[var(--l6-line)] bg-white",
                s.state === "off" && "bg-[var(--l6-bg)] text-[var(--l6-muted)]",
              )}
            >
              <span className="w-10 shrink-0 tabular-nums text-[11.5px] text-[var(--l6-muted)]">{s.t}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{s.who}</span>
              {s.state === "new" ? <Status tone="green">Booked by AI</Status> : null}
            </li>
          ))}
        </ol>
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--l6-line)] bg-white p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--l6-muted)]">On the call</p>
            <p className="mt-2 rounded-lg bg-[var(--l6-bg)] px-3 py-2 text-[12.5px]">“Saturday ko spa ka slot milega?”</p>
            <p className="mt-2 rounded-lg bg-[var(--l6-brand)] px-3 py-2 text-[12.5px] text-white">“Haan, 2 baje ya 3 baje. Kaunsa chahiye?”</p>
            <p className="mt-2 rounded-lg bg-[var(--l6-bg)] px-3 py-2 text-[12.5px]">“2 baje.”</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[var(--l6-line)] bg-white p-3 text-[12px]">
            <CalendarCheck className="h-4 w-4 text-[#10b981]" aria-hidden />
            Saved, and the confirmation went out on WhatsApp.
          </div>
        </div>
      </div>
    </Window>
  )
}

/* 3. Follow up on WhatsApp. */
export function WhatsAppMock() {
  return (
    <Window title="WhatsApp · Neha Sharma">
      <div className="lp6-wa space-y-2 rounded-xl p-3">
        <p className="lp6-wa-in">Hi Neha, your spa appointment is booked for Saturday, 2 pm, with Anita. Reply 1 to confirm or 2 to change the time.</p>
        <p className="lp6-wa-out">1</p>
        <p className="lp6-wa-in">Confirmed. See you on Saturday! Here is the location: Andheri West, near the station.</p>
        <p className="lp6-wa-in">
          Advance of ₹500 to hold the slot: <u>pay link</u>
        </p>
        <p className="lp6-wa-out">Paid 👍</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[11.5px]">
        <Status tone="green">Delivered</Status>
        <Status tone="blue">Paid via Razorpay</Status>
        <Status tone="gray">Reminder Fri 6 pm</Status>
      </div>
    </Window>
  )
}

/* 4. Call people back when they ask. */
const CALLBACKS: { who: string; ask: string; at: string; tone: Tone; state: string }[] = [
  { who: "Arjun Mehta", ask: "“Call me at 11”", at: "11:00 am", tone: "green", state: "Done" },
  { who: "+91 98•• ••3210", ask: "“In 5 minutes, I’m driving”", at: "11:42 am", tone: "amber", state: "Retry 2 of 3" },
  { who: "Sana Qureshi", ask: "“After lunch is better”", at: "2:30 pm", tone: "blue", state: "Scheduled" },
  { who: "Vikram Rao", ask: "“Tomorrow morning”", at: "Tue 10:00 am", tone: "blue", state: "Scheduled" },
]

export function CallbackMock() {
  return (
    <Window title="Callbacks">
      <div className="space-y-2">
        {CALLBACKS.map((c, i) => (
          <div key={c.who} className="flex items-center gap-3 rounded-xl border border-[var(--l6-line)] bg-white px-3 py-2.5">
            <Avatar name={c.who} i={i + 2} size={28} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium">{c.who}</p>
              <p className="truncate text-[11.5px] text-[var(--l6-muted)]">{c.ask}</p>
            </div>
            <span className="hidden items-center gap-1 text-[11.5px] tabular-nums text-[var(--l6-muted)] sm:flex">
              <Clock className="h-3 w-3" aria-hidden /> {c.at}
            </span>
            <Status tone={c.tone}>{c.state}</Status>
          </div>
        ))}
      </div>
    </Window>
  )
}

/* 5. Hand off to a person, with the transcript. */
export function HandoffMock() {
  return (
    <Window title="Handoff · Ringing your team">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="lp6-ai-card">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold">
            <PhoneForwarded className="h-3.5 w-3.5 text-[var(--l6-brand)]" aria-hidden /> Meera needs a person
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed">
            Asking about a refund for a cancelled package. Policy needs a manager’s call. She prefers Marathi.
          </p>
          <div className="mt-3 space-y-1.5 border-t border-[var(--l6-line)] pt-3 text-[11.5px] text-[var(--l6-muted)]">
            <p>
              <b className="text-[var(--l6-ink)]">Caller:</b> माझं पॅकेज रद्द झालं, पैसे परत मिळतील का?
            </p>
            <p>
              <b className="text-[var(--l6-ink)]">AI:</b> I’m connecting you to our manager now.
            </p>
          </div>
        </div>
        <ul className="space-y-2">
          {[
            { n: "Anita (manager)", s: "Ringing", tone: "amber" as Tone },
            { n: "Farhan", s: "Ringing", tone: "amber" as Tone },
            { n: "Divya", s: "On a call", tone: "gray" as Tone },
          ].map((p, i) => (
            <li key={p.n} className="flex items-center gap-2.5 rounded-xl border border-[var(--l6-line)] bg-white px-3 py-2.5 text-[12.5px]">
              <Avatar name={p.n} i={i + 4} size={26} />
              <span className="min-w-0 flex-1 truncate font-medium">{p.n}</span>
              <Status tone={p.tone}>{p.s}</Status>
            </li>
          ))}
          <li className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--l6-ink)] px-3 py-2.5 text-[12px] font-medium text-white">
            <PhoneIncoming className="h-3.5 w-3.5" aria-hidden /> First to answer gets the transcript
          </li>
        </ul>
      </div>
    </Window>
  )
}

/* 6. The live floor. */
export function LiveFloorMock() {
  return (
    <Window title="Live floor">
      <div className="space-y-2">
        {LIVE_CALLS.map((c, i) => (
          <div key={c.who} className="flex items-center gap-3 rounded-xl border border-[var(--l6-line)] bg-white px-3 py-2.5">
            <Avatar name={c.who} i={i} size={28} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium">{c.who}</p>
              <p className="truncate text-[11.5px] text-[var(--l6-muted)]">
                {c.lang} · {c.what}
              </p>
            </div>
            {c.live ? (
              <span className="flex items-center gap-2">
                <span className="lp6-bars" aria-hidden>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <Status tone="green">Live</Status>
              </span>
            ) : (
              <Status tone="gray">Ended</Status>
            )}
          </div>
        ))}
      </div>
    </Window>
  )
}

/* The big console window in "Live from day one". */
const HOURS = [12, 18, 26, 34, 41, 38, 29, 33, 44, 52, 47, 31]
const NAV = [
  { icon: LayoutGrid, label: "Dashboard", on: true },
  { icon: PhoneCall, label: "Calls" },
  { icon: Headphones, label: "Agents" },
  { icon: CalendarCheck, label: "Appointments" },
  { icon: MessageCircle, label: "WhatsApp" },
  { icon: Users, label: "Contacts" },
  { icon: BarChart3, label: "Reports" },
  { icon: Settings, label: "Settings" },
]

export function ConsoleMock() {
  const max = Math.max(...HOURS)
  return (
    <Window title="CallPlus console" className="lp6-console">
      <div className="grid gap-4 md:grid-cols-[170px_minmax(0,1fr)]">
        <nav aria-hidden className="hidden flex-col gap-0.5 md:flex">
          {NAV.map((n) => (
            <span key={n.label} className={cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px]", n.on ? "bg-white font-medium shadow-sm" : "text-[var(--l6-muted)]")}>
              <n.icon className="h-3.5 w-3.5" /> {n.label}
            </span>
          ))}
        </nav>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {[
              { k: "Calls answered", v: "128", d: "+18%" },
              { k: "Bookings", v: "41", d: "+9" },
              { k: "Callbacks made", v: "12", d: "on time" },
              { k: "Handed to team", v: "6", d: "with transcript" },
            ].map((s) => (
              <div key={s.k} className="rounded-xl border border-[var(--l6-line)] bg-white p-3">
                <p className="text-[11px] text-[var(--l6-muted)]">{s.k}</p>
                <p className="mt-1 text-[22px] font-medium tabular-nums tracking-tight">{s.v}</p>
                <p className="text-[10.5px] text-[#059669]">{s.d}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="rounded-xl border border-[var(--l6-line)] bg-white p-3">
              <p className="text-[12px] font-medium">Calls by hour</p>
              <div className="mt-3 flex h-[120px] items-end gap-1.5" aria-hidden>
                {HOURS.map((h, i) => (
                  <span key={i} className="lp6-bar flex-1 rounded-t-md" style={{ height: `${(h / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] text-[var(--l6-muted)]">
                <span>9 am</span>
                <span>3 pm</span>
                <span>9 pm</span>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--l6-line)] bg-white p-3">
              <p className="text-[12px] font-medium">Activity</p>
              <ul className="mt-2 space-y-2.5 text-[11.5px]">
                {[
                  { t: "Booked spa for Neha, Sat 2 pm", s: "2 min ago" },
                  { t: "Called Arjun back at 11", s: "14 min ago" },
                  { t: "Sent pay link on WhatsApp", s: "22 min ago" },
                  { t: "Rang the team for Meera", s: "40 min ago" },
                ].map((a) => (
                  <li key={a.t} className="flex items-start gap-2">
                    <ArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-[var(--l6-brand)]" aria-hidden />
                    <span className="min-w-0 flex-1">
                      {a.t}
                      <span className="block text-[10.5px] text-[var(--l6-muted)]">{a.s}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Window>
  )
}
