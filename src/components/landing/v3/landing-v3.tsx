"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  Headphones,
  Languages,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneForwarded,
  Play,
  Plus,
  Rocket,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import "./landing-v3.css"
import { MetaMark, RazorpayMark, WhatsAppMark } from "../brand-marks"
import { TIERS } from "../pricing"
import { FAQS } from "@/lib/faq-data"
import { ANSWERS, answerUrl } from "@/lib/answers"
import { homeJsonLd } from "@/lib/seo"
import { MESSAGE_RATES, MINUTE_TIERS, OWN_LINE_RATE } from "@/lib/rates"

/* The marketing page. Indigo and coral, a collage of AI imagery in the hero, and a band of colour
   between groups of sections. Every number on it is a real product fact; the sample calls are
   labelled as samples. */

const IMG = {
  receptionist: "/hero/callcenter-3d-ai-receptionist.jpg",
  command: "/hero/callcenter-3d-command-center.jpg",
  network: "/hero/callcenter-3d-telephony-network.jpg",
}

const inr0 = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN")
const inr2 = (v: number) => "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const LOWEST_ANSWERED_RATE = Math.min(...MINUTE_TIERS.map((t) => t.inbound))

/* ── Small helpers ───────────────────────────────────────────────────────────────────────────────── */

function useInView<T extends HTMLElement>(margin = "0px 0px -10% 0px") {
  const ref = React.useRef<T>(null)
  const [inView, setInView] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setInView(true))
      return () => cancelAnimationFrame(id)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true)
        io.disconnect()
      }
    }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, inView] as const
}

/** Rises into place the first time it scrolls into view. */
function Reveal({ children, delay = 0, className, as: Tag = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <Tag ref={ref as React.RefObject<never>} data-in={inView} className={cn("lp3-reveal", className)} style={{ ["--d" as string]: `${delay}ms` }}>
      {children}
    </Tag>
  )
}

/** Counts up to a number the first time it is seen. The final value is what a screen reader and a search engine get. */
function CountUp({ to, decimals = 0, prefix = "", suffix = "" }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const [ref, inView] = useInView<HTMLSpanElement>("0px 0px -5% 0px")
  const [v, setV] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (!inView || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400)
      setV(to * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to])
  const shown = v ?? to
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  )
}

function Wrap({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("mx-auto w-full max-w-[1180px] scroll-mt-24 px-5 sm:px-8", className)}>
      {children}
    </section>
  )
}

function Heading({ title, sub, className }: { title: string; sub?: string; className?: string }) {
  return (
    <Reveal className={cn("mx-auto max-w-2xl text-center", className)}>
      <h2 className="text-[clamp(28px,3.6vw,40px)] font-bold leading-[1.15]" style={{ textWrap: "balance" }}>{title}</h2>
      {sub ? <p className="mt-3 text-[15px] leading-relaxed text-[var(--body)]">{sub}</p> : null}
    </Reveal>
  )
}

function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 text-[19px] font-bold tracking-tight", light ? "text-white" : "text-[var(--ink)]")}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--coral)] shadow-[0_8px_18px_-8px_rgba(242,84,91,0.9)]">
        <Phone className="h-4 w-4 text-white" strokeWidth={2.4} />
      </span>
      <span>
        Call<span className="text-[var(--coral)]">Plus</span>
      </span>
    </Link>
  )
}

/** A little audio level meter, for "the AI is talking". */
function Bars({ className, tone = "bg-[var(--coral)]" }: { className?: string; tone?: string }) {
  return (
    <span aria-hidden className={cn("flex h-4 items-end gap-[3px]", className)}>
      {[55, 100, 70, 90, 45].map((h, i) => (
        <i key={i} className={cn("lp3-bar w-[3px] rounded-full", tone)} style={{ height: `${h}%`, animationDelay: `${i * 120}ms` }} />
      ))}
    </span>
  )
}

/* ── Top bar and navigation ──────────────────────────────────────────────────────────────────────── */

const NAV = [
  { label: "Home", href: "#top" },
  { label: "Services", href: "#services" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "Answers", href: "/answers" },
  { label: "Contact", href: "/contact" },
]

function TopBar({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="bg-[var(--indigo)] text-[12.5px] text-white/85">
      <div className="mx-auto flex h-9 max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-8">
        <p className="flex min-w-0 items-center gap-2 truncate">
          <Languages className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">AI receptionist for calls and WhatsApp · 22 Indian languages</span>
        </p>
        <nav aria-label="Account" className="hidden shrink-0 items-center gap-4 sm:flex">
          <Link href="/contact" className="hover:text-white">Support</Link>
          <span aria-hidden className="h-3 w-px bg-white/30" />
          <Link href={signedIn ? "/dashboard" : "/login"} className="hover:text-white">{signedIn ? "Console" : "Log in"}</Link>
        </nav>
      </div>
    </div>
  )
}

function Nav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])
  const cta = signedIn ? { href: "/dashboard", label: "Open console" } : { href: "/signup", label: "Start free" }
  return (
    <header className={cn("sticky top-0 z-50 border-b bg-white/90 backdrop-blur-xl transition-shadow", scrolled ? "border-[var(--line)] shadow-[0_10px_30px_-24px_rgba(29,27,76,0.5)]" : "border-transparent")}>
      <div className="mx-auto flex h-[70px] max-w-[1180px] items-center justify-between gap-6 px-5 sm:px-8">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-7 text-[14px] font-medium text-[var(--body)] lg:flex">
          {NAV.map((l) =>
            l.href.startsWith("#") ? (
              <a key={l.label} href={l.href} className="inline-flex items-center gap-1 transition-colors hover:text-[var(--coral)]">
                {l.label}
                {l.label === "Services" ? <ChevronDown className="h-3.5 w-3.5 opacity-60" /> : null}
              </a>
            ) : (
              <Link key={l.label} href={l.href} className="transition-colors hover:text-[var(--coral)]">{l.label}</Link>
            ),
          )}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={cta.href} className="lp3-btn lp3-btn-coral hidden sm:inline-flex">
            {cta.label} <ArrowRight className="lp3-arrow h-4 w-4" />
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="lp3-mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-md text-[var(--ink)] outline-none transition hover:bg-[var(--soft)] focus-visible:ring-2 focus-visible:ring-[var(--coral)] lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <div id="lp3-mobile-menu" data-open={open} className="lp3-menu lg:hidden" aria-hidden={!open}>
        <div>
          <nav aria-label="Menu" className="mx-auto flex max-w-[1180px] flex-col px-5 pb-4 sm:px-8">
            {NAV.map((l) => (
              <a key={l.label} href={l.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="flex min-h-12 items-center justify-between border-t border-[var(--line)] text-[15px] text-[var(--ink)]">
                {l.label}
                <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
              </a>
            ))}
            <Link href={cta.href} tabIndex={open ? 0 : -1} className="lp3-btn lp3-btn-coral mt-3 w-full">
              {cta.label} <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
}

/* ── Hero ────────────────────────────────────────────────────────────────────────────────────────── */

function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="top" className="relative overflow-hidden scroll-mt-24">
      {/* Soft shapes behind everything, as in a printed brochure. */}
      <div aria-hidden className="pointer-events-none absolute -left-40 top-24 h-80 w-80 rounded-full bg-[#efeaff] blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute right-[-10%] top-[-20%] h-[520px] w-[520px] rounded-full bg-[#fff1f1] blur-3xl" />

      <div className="relative mx-auto grid max-w-[1180px] items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
        <div>
          <p className="lp3-eyebrow flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5" /> AI phone and WhatsApp receptionist
          </p>
          <h1 id="what-is-callplus" className="mt-5 text-[clamp(38px,5.6vw,64px)] font-extrabold leading-[1.05]" style={{ textWrap: "balance" }}>
            An AI That Answers{" "}
            <span className="lp3-underline text-[var(--indigo)]">
              Every Call.
              <svg aria-hidden viewBox="0 0 300 30" preserveAspectRatio="none">
                <path d="M4 20 C 70 6, 160 4, 296 14" fill="none" stroke="var(--coral)" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-[16.5px] leading-relaxed text-[var(--body)]">
            It picks up in under a second, speaks the caller&apos;s language, books the appointment and sends the
            confirmation on WhatsApp. Day and night, without anyone on hold.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href={signedIn ? "/dashboard" : "/signup"} className="lp3-btn lp3-btn-coral px-6">
              {signedIn ? "Open console" : "Start free"} <ArrowRight className="lp3-arrow h-4 w-4" />
            </Link>
            <a href="#demo" className="group inline-flex items-center gap-3 text-[14px] font-semibold text-[var(--ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--coral)] rounded-full">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-[var(--coral)] shadow-[0_10px_26px_-10px_rgba(242,84,91,0.7)] ring-1 ring-[#ffe0e1] transition-transform group-hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
              Watch it work
            </a>
          </div>

          {/* Facts, where a template would put a made-up customer count. */}
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <div className="flex items-center gap-3">
              <span className="flex -space-x-3">
                {[IMG.receptionist, IMG.command, IMG.network].map((src) => (
                  <span key={src} className="relative h-11 w-11 overflow-hidden rounded-full ring-[3px] ring-white">
                    <Image src={src} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                ))}
              </span>
              <p className="leading-tight">
                <span className="block text-[20px] font-bold tabular-nums">22</span>
                <span className="text-[12.5px] text-[var(--body)]">Indian languages</span>
              </p>
            </div>
            <span aria-hidden className="hidden h-10 w-px bg-[var(--line)] sm:block" />
            <p className="leading-tight">
              <span className="block text-[20px] font-bold">24×7</span>
              <span className="text-[12.5px] text-[var(--body)]">Always answering</span>
            </p>
            <span aria-hidden className="hidden h-10 w-px bg-[var(--line)] sm:block" />
            <p className="leading-tight">
              <span className="block text-[20px] font-bold">10 min</span>
              <span className="text-[12.5px] text-[var(--body)]">Free, no card</span>
            </p>
          </div>
        </div>

        {/* The collage: three AI scenes in a circle, a rounded tile and a small circle, with shapes around them. */}
        <div className="relative mx-auto h-[380px] w-full max-w-[520px] sm:h-[500px]">
          <svg aria-hidden className="lp3-float-3 absolute left-[38%] top-0 h-6 w-6 text-[var(--coral)]" viewBox="0 0 24 24">
            <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <svg aria-hidden className="absolute bottom-6 right-2 h-24 w-32 text-[#c9c2f5]" viewBox="0 0 120 90">
            {Array.from({ length: 30 }).map((_, i) => (
              <circle key={i} cx={8 + (i % 6) * 21} cy={8 + Math.floor(i / 6) * 18} r="2.5" fill="currentColor" />
            ))}
          </svg>
          <span aria-hidden className="absolute right-[4%] top-[6%] h-[64%] w-[64%] rounded-full bg-[#ebe7ff]" />
          <span aria-hidden className="lp3-float-2 absolute bottom-[10%] left-[44%] h-14 w-14 rounded-full border-[5px] border-[var(--coral)]" />

          <div className="lp3-float absolute right-0 top-[3%] aspect-square w-[66%] overflow-hidden rounded-full border-[8px] border-white shadow-[0_30px_70px_-30px_rgba(29,27,76,0.55)]">
            <Image src={IMG.receptionist} alt="The AI receptionist, a voice agent that answers calls" fill priority sizes="(max-width: 640px) 66vw, 340px" className="object-cover" />
          </div>
          <div className="lp3-float-2 absolute left-0 top-0 h-[46%] w-[40%] overflow-hidden rounded-[2rem] border-[6px] border-white shadow-[0_24px_60px_-28px_rgba(29,27,76,0.55)]">
            <Image src={IMG.command} alt="The AI command centre watching live calls" fill sizes="(max-width: 640px) 40vw, 210px" className="object-cover" />
          </div>
          <div className="lp3-float absolute bottom-[4%] left-[8%] aspect-square w-[34%] overflow-hidden rounded-full border-[6px] border-white shadow-[0_24px_60px_-28px_rgba(29,27,76,0.55)]" style={{ animationDelay: "-2s" }}>
            <Image src={IMG.network} alt="Calls routed across the voice network" fill sizes="(max-width: 640px) 34vw, 180px" className="object-cover" />
          </div>

          {/* A live call chip floating in front. */}
          <div className="lp3-float-3 absolute bottom-[26%] right-[-2%] flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 shadow-[0_20px_44px_-20px_rgba(29,27,76,0.5)] ring-1 ring-[var(--line)] sm:right-[-6%]">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#fff0f0] text-[var(--coral)]"><PhoneCall className="h-4 w-4" /></span>
            <span className="text-[12.5px] leading-tight">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--ink)]"><span aria-hidden className="lp3-live" /> Live call · Hindi</span>
              <span className="text-[var(--body)]">Booking for Friday, 4 PM</span>
            </span>
            <Bars />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── The three things it does, under the hero ────────────────────────────────────────────────────── */

const PILLARS = [
  { icon: Bot, title: "AI Receptionist", text: "Answers every call, books, reschedules and answers questions from your price list." },
  { icon: MessageCircle, title: "WhatsApp Follow-up", text: "Sends the confirmation, the reminder and the location link right after the call." },
  { icon: Headphones, title: "Call Center Console", text: "Live calls, transcripts and an inbox for every channel, for when a person steps in." },
]

function Pillars() {
  return (
    <Wrap className="relative z-10">
      <div className="grid gap-8 border-y border-[var(--line)] py-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--line)]">
        {PILLARS.map((p, i) => (
          <Reveal key={p.title} delay={i * 90} className="flex gap-4 md:px-8 md:first:pl-0 md:last:pr-0">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[var(--soft)] text-[var(--indigo)]">
              <p.icon className="h-6 w-6" strokeWidth={1.7} />
            </span>
            <span>
              <h3 className="text-[17px] font-bold">{p.title}</h3>
              <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--body)]">{p.text}</span>
            </span>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Team and AI together: copy on the left, the product on the right ───────────────────────────── */

function Together() {
  const rows = [
    { who: "Asha Nair", what: "Booked · Sat 11:00", ch: "Call", tone: "bg-emerald-50 text-emerald-700" },
    { who: "Rohit Verma", what: "Asked for a person", ch: "Call", tone: "bg-[#fff0f0] text-[var(--coral)]" },
    { who: "Priya Rao", what: "Location sent", ch: "WhatsApp", tone: "bg-emerald-50 text-emerald-700" },
    { who: "Karthik S.", what: "Callback at 4:35 PM", ch: "Call", tone: "bg-[var(--soft)] text-[var(--indigo)]" },
    { who: "Meera Joshi", what: "Price list question", ch: "Chat", tone: "bg-emerald-50 text-emerald-700" },
  ]
  return (
    <Wrap className="mt-24 grid items-center gap-14 lg:mt-28 lg:grid-cols-[0.9fr_1.1fr]">
      <Reveal>
        <p className="lp3-eyebrow">Your team, plus AI</p>
        <h2 className="mt-3 text-[clamp(28px,3.6vw,40px)] font-bold leading-[1.15]">Bring Your Team and AI Together</h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--body)]">
          The AI takes the routine calls. When someone needs a person, their phone rings with the whole conversation
          already on screen, so nobody asks the caller to start again.
        </p>
        <ul className="mt-6 space-y-3 text-[14.5px] text-[var(--ink)]">
          {["Every call answered and written down", "Your phones ring only when a person is needed", "Calls, WhatsApp, chat and email in one inbox"].map((t) => (
            <li key={t} className="flex items-start gap-3">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#fff0f0] text-[var(--coral)]"><Check className="h-3 w-3" strokeWidth={3} /></span>
              {t}
            </li>
          ))}
        </ul>
        <Link href="/answers/human-handoff" className="lp3-btn lp3-btn-coral mt-8">
          How handoff works <ArrowRight className="lp3-arrow h-4 w-4" />
        </Link>
      </Reveal>

      <Reveal delay={120} className="lp3-tilt-stage relative">
        <div className="lp3-tilt relative">
          {/* The console window. */}
          <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white shadow-[0_40px_80px_-40px_rgba(29,27,76,0.55)]">
            <div className="flex items-center gap-1.5 border-b border-[var(--line)] bg-[#fafaff] px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 text-[11.5px] font-medium text-[var(--muted)]">CallPlus · Inbox</span>
            </div>
            <div className="grid grid-cols-[1fr] sm:grid-cols-[150px_1fr]">
              <div className="hidden space-y-1 border-r border-[var(--line)] p-3 text-[12px] sm:block">
                {[["Inbox", true], ["Live calls", false], ["WhatsApp", false], ["Customers", false], ["Reports", false]].map(([t, on]) => (
                  <p key={t as string} className={cn("rounded-md px-2.5 py-1.5", on ? "bg-[var(--soft)] font-semibold text-[var(--indigo)]" : "text-[var(--body)]")}>{t as string}</p>
                ))}
              </div>
              <ul className="divide-y divide-[var(--line)] text-[12.5px] sm:pl-14">
                {rows.map((r) => (
                  <li key={r.who} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--soft)] text-[11px] font-semibold text-[var(--indigo)]">{r.who[0]}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-[var(--ink)]">{r.who}</span>
                        <span className="block truncate text-[var(--muted)]">{r.ch}</span>
                      </span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium", r.tone)}>{r.what}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* The live call card, overlapping the window like a phone held in front of it. */}
          <div className="absolute -left-4 top-10 hidden w-[210px] overflow-hidden rounded-2xl bg-white shadow-[0_34px_70px_-26px_rgba(29,27,76,0.7)] ring-1 ring-[var(--line)] sm:block" style={{ transform: "translateZ(60px)" }}>
            <div className="bg-gradient-to-br from-[#5b4ad6] to-[var(--indigo)] px-4 pb-6 pt-4 text-white">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-white/80"><span aria-hidden className="lp3-live" /> AI on the line</p>
              <p className="mt-2 text-[14px] font-semibold">Rohit Verma</p>
              <p className="text-[11.5px] text-white/75">Hindi · 01:12</p>
              <Bars className="mt-3 h-5" tone="bg-white" />
            </div>
            <div className="-mt-3 space-y-2 rounded-t-2xl bg-white p-3 text-[11.5px] leading-snug">
              <p className="rounded-lg rounded-bl-sm bg-[var(--soft)] px-2.5 py-1.5 text-[var(--ink)]">Kisi insaan se baat ho sakti hai?</p>
              <p className="ml-auto max-w-[90%] rounded-lg rounded-br-sm bg-[var(--indigo)] px-2.5 py-1.5 text-white">Bilkul, main abhi jod raha hoon.</p>
              <p className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[var(--body)]"><PhoneForwarded className="h-3 w-3 text-[var(--coral)]" /> Ringing Dev, with transcript</p>
            </div>
          </div>
        </div>
      </Reveal>
    </Wrap>
  )
}

/* ── Services grid ───────────────────────────────────────────────────────────────────────────────── */

const SERVICES = [
  { icon: Languages, title: "Speaks Your Customer's Language", text: "Hears 22 Indian languages and English, and replies aloud in 11. Callers can interrupt, like a real conversation." },
  { icon: CalendarClock, title: "Books and Reschedules", text: "Checks your free slots, books the visit and moves it when plans change, without a call back to you." },
  { icon: PhoneForwarded, title: "Calls People Back", text: "\"Call me in five minutes\" and it does, knowing why. No answer? It tries again later." },
  { icon: MessageCircle, title: "Follows Up on WhatsApp", text: "Confirmations, reminders and links go out on WhatsApp the moment the call ends." },
  { icon: BookOpen, title: "Knows Your Business", text: "Upload prices, timings and policies. It answers from them, and you can read every call afterwards." },
  { icon: Lock, title: "Private by Design", text: "Every workspace is kept apart, and call recording stays off until you turn it on." },
]

function Services() {
  return (
    <Wrap id="services" className="mt-24 lg:mt-28">
      <Heading title="Everything Your Front Desk Does" sub="From the first ring to the follow-up, handled by AI and handed to your team when it matters." />
      <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((s, i) => (
          <Reveal as="li" key={s.title} delay={(i % 3) * 90} className="lp3-card p-7">
            <span className="grid h-14 w-14 place-items-center rounded-lg border border-[#ffd9db] bg-[#fff6f6] text-[var(--coral)]">
              <s.icon className="h-6 w-6" strokeWidth={1.6} />
            </span>
            <h3 className="mt-6 text-[17px] font-bold">{s.title}</h3>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--body)]">{s.text}</p>
          </Reveal>
        ))}
      </ul>
    </Wrap>
  )
}

/* ── Indigo band ─────────────────────────────────────────────────────────────────────────────────── */

function Band({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative mt-24 overflow-hidden bg-[var(--indigo)] py-20 text-center text-white lg:mt-28">
      <span aria-hidden className="absolute -left-24 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5" />
      <span aria-hidden className="absolute -bottom-32 right-[-6rem] h-96 w-96 rounded-full border-[50px] border-white/5" />
      <Reveal className="relative mx-auto max-w-2xl px-5">
        <h2 className="text-[clamp(28px,3.6vw,40px)] font-bold leading-[1.15] !text-white">Your Calls Get Answered Wherever You Are</h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-white/80">At 2 AM, on a holiday, during the lunch rush. The AI picks up, and you read what happened when you are free.</p>
        <Link href={signedIn ? "/dashboard" : "/signup"} className="lp3-btn lp3-btn-white mt-8 px-6">
          {signedIn ? "Open console" : "Start free"} <ArrowRight className="lp3-arrow h-4 w-4" />
        </Link>
        <p className="mt-4 text-[13px] text-white/70">10 free AI minutes · No card needed</p>
      </Reveal>
    </section>
  )
}

/* ── Get started: three steps beside a card ──────────────────────────────────────────────────────── */

function GetStarted({ signedIn }: { signedIn: boolean }) {
  const steps = [
    { icon: Phone, title: "Connect Your Own Number", text: "Bring an Exotel number or WhatsApp. It takes a few minutes and no engineer." },
    { icon: BookOpen, title: "Teach It Your Business", text: "Add your prices, timings and policies, then pick a ready-made receptionist and a voice." },
    { icon: Rocket, title: "Go Live the Same Afternoon", text: "It answers every call from then on. Your team steps in only when it should." },
  ]
  return (
    <Wrap id="how" className="mt-24 grid items-start gap-10 lg:mt-28 lg:grid-cols-[1.15fr_0.85fr]">
      <ol className="space-y-5">
        {steps.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 90} className="lp3-card flex gap-5 p-6">
            <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-[var(--soft)] text-[var(--indigo)]">
              <s.icon className="h-6 w-6" strokeWidth={1.7} />
              <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[var(--coral)] text-[11px] font-bold tabular-nums text-white">{i + 1}</span>
            </span>
            <span>
              <h3 className="text-[17px] font-bold">{s.title}</h3>
              <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--body)]">{s.text}</span>
            </span>
          </Reveal>
        ))}
      </ol>
      <Reveal delay={120} className="rounded-xl border border-[var(--line)] bg-white p-8 shadow-[0_30px_70px_-40px_rgba(29,27,76,0.45)]">
        <h2 className="text-[26px] font-bold">Get Started Free</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--body)]">Set it up in one sitting. You only pay once it is answering real calls.</p>
        <ul className="mt-6 space-y-3 text-[14px]">
          {["10 free AI minutes, no card", "A ready-made receptionist to start from", "Your own number, or a browser call to test"].map((t) => (
            <li key={t} className="flex items-center gap-3 rounded-md border border-[var(--line)] bg-[#fcfcff] px-4 py-3 text-[var(--ink)]">
              <Check className="h-4 w-4 shrink-0 text-[var(--coral)]" strokeWidth={2.6} /> {t}
            </li>
          ))}
        </ul>
        <Link href={signedIn ? "/dashboard" : "/signup"} className="lp3-btn lp3-btn-coral mt-7 w-full">
          {signedIn ? "Open console" : "Create your free account"} <ArrowRight className="lp3-arrow h-4 w-4" />
        </Link>
      </Reveal>
    </Wrap>
  )
}

/* ── Plans ───────────────────────────────────────────────────────────────────────────────────────── */

function Plans({ signedIn }: { signedIn: boolean }) {
  const paid = TIERS.filter((t) => t.monthly > 0).slice(0, 3)
  const free = TIERS.find((t) => t.monthly === 0)
  return (
    <Wrap id="pricing" className="mt-24 lg:mt-28">
      <Heading title="Choose Your Best Plan" sub="Prices in rupees, before GST. Pay yearly and get two months free." />
      <div className="mx-auto mt-12 grid max-w-[1000px] gap-6 md:grid-cols-3">
        {paid.map((t, i) => {
          const featured = Boolean(t.featured)
          return (
            <Reveal key={t.name} delay={i * 90} className={cn("lp3-card flex flex-col overflow-hidden text-center", featured && "md:-translate-y-3 border-transparent shadow-[0_34px_70px_-34px_rgba(74,60,196,0.6)]")}>
              <div className="px-6 pt-8">
                <h3 className="text-[18px] font-bold">{t.name}</h3>
                <p className="mt-1 text-[13px] text-[var(--muted)]">{t.tag}</p>
              </div>
              <div className={cn("mt-6 py-6", featured ? "bg-[var(--indigo)] text-white" : "border-y border-[var(--line)] bg-[#fcfcff]")}>
                <p className="flex items-baseline justify-center gap-1.5">
                  <span className={cn("text-[40px] font-extrabold leading-none tabular-nums", featured ? "text-white" : "text-[var(--ink)]")}>{inr0(t.monthly)}</span>
                  <span className={cn("text-[13px]", featured ? "text-white/80" : "text-[var(--body)]")}>/ month</span>
                </p>
              </div>
              <ul className="flex-1 space-y-3 px-6 py-7 text-[14px] text-[var(--body)]">
                {t.features.slice(0, 5).map((f) => (
                  <li key={f} className="flex items-start justify-center gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--coral)]" strokeWidth={2.6} />
                    <span className="text-left">{f}</span>
                  </li>
                ))}
              </ul>
              <div className="px-6 pb-8">
                <Link href={signedIn ? "/billing" : "/signup"} className={cn("lp3-btn w-full", featured ? "lp3-btn-coral" : "lp3-btn-indigo")}>
                  {t.cta}
                </Link>
              </div>
            </Reveal>
          )
        })}
      </div>
      <p className="mt-8 text-center text-[14px] text-[var(--body)]">
        {free ? <>Just trying it? The <strong className="text-[var(--ink)]">{free.name}</strong> plan has 10 AI minutes and no card. </> : null}
        Or pay as you use, from {inr2(LOWEST_ANSWERED_RATE)} an answered minute.{" "}
        <Link href="/pricing" className="font-semibold text-[var(--coral)] underline-offset-4 hover:underline">See all pricing</Link>
      </p>
    </Wrap>
  )
}

/* ── Stats band ──────────────────────────────────────────────────────────────────────────────────── */

function Stats() {
  const stats = [
    { el: <CountUp to={22} />, label: "Indian languages understood" },
    { el: <CountUp to={11} />, label: "Languages spoken aloud" },
    { el: <CountUp to={10} />, label: "Free AI minutes to start" },
    { el: <CountUp to={OWN_LINE_RATE} decimals={2} prefix="₹" />, label: "A browser call, per minute" },
  ]
  return (
    <section className="mt-24 bg-[var(--indigo)] py-14 text-white lg:mt-28">
      <dl className="mx-auto grid max-w-[1180px] grid-cols-2 gap-y-10 px-5 sm:px-8 md:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 80} className="flex flex-col items-center text-center md:border-r md:border-white/15 md:last:border-r-0">
            <dt className="order-2 mt-2 text-[13.5px] text-white/75">{s.label}</dt>
            <dd className="order-1 text-[clamp(34px,4vw,46px)] font-extrabold leading-none">{s.el}</dd>
          </Reveal>
        ))}
      </dl>
    </section>
  )
}

/* ── Offer, with an isometric 3D platform ────────────────────────────────────────────────────────── */

function Offer({ signedIn }: { signedIn: boolean }) {
  const items = [
    { icon: Wallet, title: "Pay As You Use", text: `No monthly fee. Answered calls from ${inr2(LOWEST_ANSWERED_RATE)} a minute, and your balance never expires.` },
    { icon: MessageCircle, title: "WhatsApp and Email Included", text: `WhatsApp ${inr2(MESSAGE_RATES.whatsapp)} and email ${inr2(MESSAGE_RATES.email)} a message, from the same wallet.` },
  ]
  const cubes = [
    { icon: Phone, cls: "left-[6%] top-[16%] bg-[var(--coral)]", d: "0s" },
    { icon: MessageCircle, cls: "right-[8%] top-[6%] bg-[#22c55e]", d: "-1.5s" },
    { icon: Mail, cls: "right-[2%] bottom-[22%] bg-[#f59e0b]", d: "-3s" },
    { icon: Bot, cls: "left-[12%] bottom-[10%] bg-[var(--indigo)]", d: "-4.5s" },
  ]
  return (
    <Wrap className="mt-24 grid items-center gap-12 lg:mt-28 lg:grid-cols-2">
      <Reveal>
        <h2 className="text-[clamp(28px,3.6vw,40px)] font-bold leading-[1.15]">
          Start With <span className="text-[var(--coral)]">10 Free AI Minutes</span> Today
        </h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--body)]">Try it on your own calls before you pay a rupee.</p>
        <div className="mt-8 space-y-4">
          {items.map((it) => (
            <div key={it.title} className="lp3-card flex gap-4 p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[#fff6f6] text-[var(--coral)]"><it.icon className="h-5 w-5" strokeWidth={1.7} /></span>
              <span>
                <h3 className="text-[16px] font-bold">{it.title}</h3>
                <span className="mt-1 block text-[14px] leading-relaxed text-[var(--body)]">{it.text}</span>
              </span>
            </div>
          ))}
        </div>
        <Link href={signedIn ? "/dashboard" : "/signup"} className="lp3-btn lp3-btn-coral mt-8">
          {signedIn ? "Open console" : "Claim free minutes"} <ArrowRight className="lp3-arrow h-4 w-4" />
        </Link>
      </Reveal>

      {/* An isometric platform in three layers, with channel icons floating around it. */}
      <div aria-hidden className="lp3-iso-stage relative mx-auto h-[360px] w-full max-w-[460px] sm:h-[420px]">
        <div className="absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 sm:h-[280px] sm:w-[280px]">
          <div className="lp3-iso h-full w-full">
            <div className="lp3-iso-layer bg-[#d9d3ff] shadow-[30px_30px_60px_rgba(74,60,196,0.25)]" />
            <div className="lp3-iso-layer bg-[#8f80ef]" style={{ transform: "translateZ(30px)" }} />
            <div className="lp3-iso-layer lp3-iso-float grid place-items-center bg-white shadow-[0_0_0_1px_rgba(74,60,196,0.15)]">
              <div className="grid grid-cols-2 gap-3 p-6">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--indigo)] text-white"><Bot className="h-7 w-7" /></span>
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[var(--coral)] text-white"><PhoneCall className="h-7 w-7" /></span>
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#22c55e] text-white"><MessageCircle className="h-7 w-7" /></span>
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[#f59e0b] text-white"><Users className="h-7 w-7" /></span>
              </div>
            </div>
          </div>
        </div>
        {cubes.map((c, i) => (
          <span key={i} className={cn("lp3-cube absolute grid h-12 w-12 place-items-center rounded-xl text-white shadow-[0_16px_30px_-12px_rgba(29,27,76,0.5)]", c.cls)} style={{ animationDelay: c.d, transform: "rotate(-8deg)" }}>
            <c.icon className="h-5 w-5" />
          </span>
        ))}
      </div>
    </Wrap>
  )
}

/* ── The demo video ──────────────────────────────────────────────────────────────────────────────── */

function Demo() {
  const ref = React.useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = React.useState(false)
  const start = () => {
    const v = ref.current
    if (!v) return
    v.controls = true
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }
  return (
    <Wrap id="demo" className="relative mt-24 lg:mt-28">
      <svg aria-hidden className="lp3-float-3 absolute -left-2 top-1/3 hidden h-6 w-6 text-[var(--indigo)] md:block" viewBox="0 0 24 24"><path d="M4 4l16 8-16 8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
      <svg aria-hidden className="lp3-float-2 absolute -right-2 top-10 hidden h-5 w-5 text-[var(--coral)] md:block" viewBox="0 0 24 24"><path d="M12 3l9 16H3z" fill="currentColor" /></svg>
      <Reveal className="relative aspect-video overflow-hidden rounded-2xl bg-[#0b0d1f] shadow-[0_40px_90px_-40px_rgba(29,27,76,0.7)]">
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          src="/hero/scene-hd.mp4"
          poster="/hero/poster-full.jpg"
          preload="none"
          playsInline
          muted
          loop
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
        />
        {!playing && (
          <button type="button" onClick={start} aria-label="Play the CallPlus demo video" className="group absolute inset-0 grid place-items-center bg-[#1d1b4c]/30 outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[var(--coral)]">
            <span className="lp3-play relative grid h-20 w-20 place-items-center rounded-full bg-[var(--coral)] text-white shadow-[0_20px_40px_-12px_rgba(242,84,91,0.9)] transition-transform group-hover:scale-105">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
          </button>
        )}
      </Reveal>
    </Wrap>
  )
}

/* ── Sample calls (in place of testimonials: these are samples, and say so) ──────────────────────── */

const SAMPLES = [
  {
    title: "Salon booking · Hindi",
    caller: "Kal shaam 5 baje haircut ka slot milega?",
    ai: "Haan ji, kal 5 baje Priya ke saath slot khaali hai. Book kar doon? Confirmation WhatsApp par aa jayega.",
  },
  {
    title: "Clinic enquiry · English",
    caller: "Is Dr Gupta available on Saturday morning?",
    ai: "Yes, Saturday at 10:30 is free. I've held it for you and sent the clinic's location on WhatsApp.",
  },
]

function SampleCalls() {
  return (
    <Wrap className="mt-24 lg:mt-28">
      <Heading title="Hear Your AI Receptionist" sub="Sample conversations, in the caller's own language." />
      <div className="mx-auto mt-12 grid max-w-[1000px] gap-6 md:grid-cols-2">
        {SAMPLES.map((s, i) => (
          <Reveal key={s.title} delay={i * 100} className="lp3-card p-7">
            <div className="flex items-start gap-4">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-4 ring-[#fff0f0]">
                <Image src={i === 0 ? IMG.receptionist : IMG.command} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <div className="min-w-0 space-y-2 text-[14px] leading-relaxed">
                <p className="text-[var(--body)]"><span className="mr-1.5 rounded bg-[var(--soft)] px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[var(--muted)]">Caller</span>&ldquo;{s.caller}&rdquo;</p>
                <p className="text-[var(--ink)]"><span className="mr-1.5 rounded bg-[#fff0f0] px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[var(--coral)]">AI</span>&ldquo;{s.ai}&rdquo;</p>
              </div>
            </div>
            <p className="mt-5 border-t border-[var(--line)] pt-4 text-[13px]">
              <span className="font-bold text-[var(--coral)]">{s.title}</span>
              <span className="text-[var(--muted)]"> · Sample call</span>
            </p>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Latest answers (in place of a blog) ─────────────────────────────────────────────────────────── */

const ARTICLE_SLUGS = ["ai-receptionist-for-indian-businesses", "hindi-ai-voice-agent", "missed-calls-and-callbacks"]
const ARTICLE_IMAGES = [IMG.receptionist, IMG.command, IMG.network]

function Articles() {
  const articles = ARTICLE_SLUGS.map((slug) => ANSWERS.find((a) => a.slug === slug)).filter((a): a is NonNullable<typeof a> => Boolean(a))
  if (articles.length === 0) return null
  return (
    <Wrap className="mt-24 lg:mt-28">
      <Heading title="Latest Answers" sub="Plain answers to what owners ask before they start." />
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {articles.map((a, i) => (
          <Reveal key={a.slug} delay={i * 90} className="lp3-card group overflow-hidden">
            <Link href={answerUrl(a.slug)} className="block outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--coral)] rounded-lg">
              <span className="relative block aspect-[16/10] overflow-hidden">
                <Image src={ARTICLE_IMAGES[i % ARTICLE_IMAGES.length]} alt="" fill sizes="(max-width: 768px) 100vw, 360px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute bottom-3 right-3 rounded-md bg-[var(--coral)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">Guide</span>
              </span>
              <span className="block p-6">
                <span className="text-[12px] font-medium text-[var(--muted)]">CallPlus Answers</span>
                <h3 className="mt-2 text-[17px] font-bold leading-snug group-hover:text-[var(--coral)]">{a.question}</h3>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--coral)]">Read more <ArrowRight className="h-3.5 w-3.5" /></span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Works with ──────────────────────────────────────────────────────────────────────────────────── */

function WorksWith() {
  const items = [
    { name: "WhatsApp", el: <WhatsAppMark colored={false} className="h-7 w-7" /> },
    { name: "Exotel", el: <span className="text-[20px] font-bold tracking-tight">Exotel</span> },
    { name: "Meta", el: <MetaMark colored={false} className="h-7 w-7" /> },
    { name: "Razorpay", el: <RazorpayMark colored={false} className="h-6 w-6" /> },
    { name: "Sarvam AI", el: <span className="text-[20px] font-bold tracking-tight">Sarvam AI</span> },
  ]
  return (
    <Wrap className="mt-20 text-center">
      <p className="text-[15px] font-semibold text-[var(--ink)]">Works with the tools you already use</p>
      <ul className="mx-auto mt-8 grid max-w-4xl grid-cols-2 items-center gap-8 text-[var(--muted)] sm:grid-cols-3 md:grid-cols-5">
        {items.map((i) => (
          <li key={i.name} className="flex items-center justify-center gap-2 transition-colors hover:text-[var(--indigo)]" title={i.name}>
            {i.el}
            <span className="sr-only">{i.name}</span>
          </li>
        ))}
      </ul>
    </Wrap>
  )
}

/* ── FAQ ─────────────────────────────────────────────────────────────────────────────────────────── */

function Faq() {
  return (
    <Wrap id="faq" className="mt-24 lg:mt-28">
      <Heading title="Frequently Asked Questions" sub="Everything you need to know before you start." />
      <div className="lp3-faq mx-auto mt-12 grid max-w-3xl gap-8">
        {FAQS.map((g) => (
          <Reveal key={g.group}>
            <p className="lp3-eyebrow mb-3">{g.group}</p>
            <div className="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
              {g.items.map(([q, a]) => (
                <details key={q} className="group relative px-5 open:bg-[#fcfcff]">
                  <span aria-hidden className="absolute bottom-3 left-0 top-3 w-[3px] scale-y-0 rounded-full bg-[var(--coral)] transition-transform duration-300 group-open:scale-y-100 motion-reduce:transition-none" />
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[15px] font-semibold">{q}</h3>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--soft)] text-[var(--indigo)] transition-colors group-open:bg-[var(--coral)] group-open:text-white">
                      <Plus className="h-4 w-4 transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none" />
                    </span>
                  </summary>
                  <p className="pb-5 pr-10 text-[14.5px] leading-relaxed text-[var(--body)]">{a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Support strip ───────────────────────────────────────────────────────────────────────────────── */

function Support() {
  return (
    <Wrap id="final-cta" className="mt-24 lg:mt-28">
      <Reveal className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-xl bg-[var(--soft)] px-8 py-10 md:flex-row md:items-center">
        <span aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-[#e6e1ff]" />
        <div className="relative">
          <h2 className="text-[clamp(24px,3vw,32px)] font-bold">
            Still Need Our <span className="text-[var(--coral)]">Support</span>?
          </h2>
          <p className="mt-2 text-[15px] text-[var(--body)]">Read the answers, or write to us and a person replies.</p>
        </div>
        <div className="relative flex flex-wrap gap-3">
          <Link href="/answers" className="lp3-btn border border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--indigo)]">Read answers</Link>
          <Link href="/contact" className="lp3-btn lp3-btn-coral">
            Contact us <ArrowRight className="lp3-arrow h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </Wrap>
  )
}

/* ── Footer ──────────────────────────────────────────────────────────────────────────────────────── */

function Footer() {
  const links = [
    { h: "Useful Links", l: [["Services", "#services"], ["Pricing", "/pricing"], ["How it works", "#how"], ["About", "/about"], ["Contact", "/contact"]] },
    { h: "Help", l: [["Answers", "/answers"], ["API docs", "/docs"], ["Security", "/security"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
  ]
  const recent = ARTICLE_SLUGS.map((slug) => ANSWERS.find((a) => a.slug === slug)).filter((a): a is NonNullable<typeof a> => Boolean(a))
  return (
    <footer className="mt-24 bg-[#1e1a5c] text-white/75 lg:mt-28">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.8fr_1.3fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed">The AI receptionist for calls and WhatsApp, made for Indian businesses.</p>
          <div className="mt-6 flex items-center gap-3 rounded-lg bg-white/5 p-4 ring-1 ring-white/10">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-[var(--coral)] text-white"><Clock className="h-5 w-5" /></span>
            <span className="text-[13px] leading-snug">
              <span className="block font-semibold text-white">Always answering</span>
              24 hours, 7 days, every holiday
            </span>
          </div>
        </div>
        {links.map((c) => (
          <nav key={c.h} aria-label={c.h}>
            <p className="text-[15px] font-bold text-white">{c.h}</p>
            <ul className="mt-4 space-y-1 text-[14px]">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {h.startsWith("#") ? <a href={h} className="inline-block py-1 transition-colors hover:text-[var(--coral)]">{t}</a> : <Link href={h} className="inline-block py-1 transition-colors hover:text-[var(--coral)]">{t}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <p className="text-[15px] font-bold text-white">Recent Answers</p>
          <ul className="mt-4 space-y-4">
            {recent.map((a, i) => (
              <li key={a.slug}>
                <Link href={answerUrl(a.slug)} className="group flex items-center gap-3">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md">
                    <Image src={ARTICLE_IMAGES[i % ARTICLE_IMAGES.length]} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span className="text-[13.5px] font-medium leading-snug text-white/90 group-hover:text-[var(--coral)]">{a.question}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-6 text-[13px] sm:px-8">
          <p>© {new Date().getFullYear()} CallPlus. All rights reserved.</p>
          <p className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
          </p>
        </div>
      </div>
    </footer>
  )
}

/** Slides up on phones once the hero is behind you, and steps aside near the end of the page. */
function StickyCta({ signedIn }: { signedIn: boolean }) {
  const [show, setShow] = React.useState(false)
  const [atEnd, setAtEnd] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setShow(window.scrollY > Math.max(520, window.innerHeight * 0.8))
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  React.useEffect(() => {
    const el = document.getElementById("final-cta")
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting || e.boundingClientRect.top < 0), { threshold: 0.1 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const visible = show && !atEnd
  return (
    <div data-show={visible} aria-hidden={!visible} className="lp3-sticky fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-white/95 px-4 pt-3 backdrop-blur-xl md:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <Link href={signedIn ? "/dashboard" : "/signup"} tabIndex={visible ? 0 : -1} className="lp3-btn lp3-btn-coral w-full">
        {signedIn ? "Open console" : "Start free · 10 minutes on us"} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

export function LandingV3({ signedIn }: { signedIn: boolean }) {
  return (
    // theme-paper keeps this page light when the visitor's system is dark: the app's global h1 rule
    // colours headings with --foreground, which would otherwise turn near-white on this white page.
    <div className="theme-paper lp3 min-h-screen pb-20 antialiased [color-scheme:light] md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(TIERS, FAQS)).replace(/</g, "\\u003c") }} />
      <TopBar signedIn={signedIn} />
      <Nav signedIn={signedIn} />
      <main>
        <Hero signedIn={signedIn} />
        <Pillars />
        <Together />
        <Services />
        <Band signedIn={signedIn} />
        <GetStarted signedIn={signedIn} />
        <Plans signedIn={signedIn} />
        <Stats />
        <Offer signedIn={signedIn} />
        <Demo />
        <SampleCalls />
        <Articles />
        <WorksWith />
        <Faq />
        <Support />
      </main>
      <Footer />
      <StickyCta signedIn={signedIn} />
    </div>
  )
}
