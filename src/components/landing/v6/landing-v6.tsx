"use client"

/* The marketing page, v6: a framed, editorial layout on warm paper. The page sits between two
   ruled borders with striped gutters; sections are separated by hairlines with corner marks.
   - Hero: a left-aligned thin headline over a twisting ribbon drawn on canvas (./ribbon).
   - A sticky list of what the agent does, each with the app window that shows it.
   - "Live from day one": the console, then four short promises.
   - An agent gallery with search and category chips; channels; security; pricing; FAQ; a closing
     call to action and a dark footer.
   Light only. Everything goes still for prefers-reduced-motion. Example data says so on screen. */

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react"
import {
  ArrowRight,
  ArrowUpRight,
  Braces,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock,
  Globe,
  Lock,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Mic,
  PauseCircle,
  Phone,
  PhoneCall,
  PhoneForwarded,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  Webhook,
  X,
  type LucideIcon,
} from "lucide-react"
import { Accordion } from "@/components/aceternity"
import { MESSAGE_RATES, MINUTE_TIERS } from "@/lib/rates"
import { agentSlugForRole } from "@/lib/ai-agents"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import { RazorpayMark, WhatsAppMark } from "../brand-marks"
import { AGENTS, CATEGORIES, HOME_FAQ, LANGUAGES, MENU, STEPS, WHAT_IS } from "../v5/content"
import { BookingMock, CallbackMock, CallsMock, ConsoleMock, HandoffMock, LiveFloorMock, WhatsAppMock } from "./mocks"
import { PriceSlider } from "./price-slider"
import { Ribbon } from "./ribbon"
import "./landing-v6.css"

/* ------------------------------------------------------------------ shared bits */

function FadeIn({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 22, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** A full-width hairline between sections, with a small square at each end on the frame. */
function Rule() {
  return <div className="lp6-rule" aria-hidden />
}

/** The section headline style: the point in ink, then the rest of the sentence muted. */
function TwoTone({ id, strong, soft, className }: { id: string; strong: string; soft: string; className?: string }) {
  return (
    <h2 id={id} className={cn("lp6-h2", className)}>
      {strong} <span className="text-[var(--l6-soft)]">{soft}</span>
    </h2>
  )
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="lp6-kicker">{children}</p>
}

function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-[16px] font-semibold tracking-tight", className)}>
      <span className="grid grid-cols-1 h-7 w-7 place-items-center rounded-[9px] bg-[var(--l6-ink)] text-white">
        <PhoneCall className="h-3.5 w-3.5" />
      </span>
      CallPlus
    </span>
  )
}

/* ------------------------------------------------------------------ top bar + navbar */

function Announcement() {
  return (
    <div className="lp6-announce">
      <Link href="/answers" className="inline-flex items-center gap-1.5">
        New: the AI switches language mid-call when the caller asks <span aria-hidden>»</span>
      </Link>
    </div>
  )
}

function Navbar({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const pathname = usePathname()
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 40))
  const start = signedIn ? { href: "/dashboard", label: "Open console" } : { href: "/signup", label: "Start free" }
  const second = signedIn ? { href: "/dashboard", label: "Console" } : { href: "/login", label: "Log in" }

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className={cn("lp6-nav", scrolled && "lp6-nav-scrolled")}>
      <div className="lp6-inner flex h-16 items-center gap-6">
        <Link href="/" aria-label="CallPlus home" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className="lp6-nav-link" aria-current={pathname === m.href || pathname?.startsWith(`${m.href}/`) ? "page" : undefined}>
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href={second.href} className="lp6-btn lp6-btn-light lp6-btn-sm hidden sm:inline-flex">
            {second.label}
          </Link>
          <Link href={start.href} className="lp6-btn lp6-btn-sm">
            {start.label}
          </Link>
          <button
            type="button"
            className="lp6-icon-btn md:hidden"
            aria-expanded={open}
            aria-controls="lp6-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="lp6-mobile-menu"
            aria-label="Site"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[var(--l6-line)] md:hidden"
          >
            <div className="lp6-inner flex flex-col py-2">
              {[...MENU, second].map((m) => (
                <Link key={m.label} href={m.href} onClick={() => setOpen(false)} className="flex items-center justify-between rounded-lg px-2 py-3 text-[15px] font-medium">
                  {m.label} <ChevronRight className="h-4 w-4 text-[var(--l6-muted)]" aria-hidden />
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ------------------------------------------------------------------ 1. hero */

function Hero({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion()
  // The headline renders at full opacity on the server (it is the page's H1); only the lines
  // below it fade in.
  const rise = (d: number) =>
    reduced ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] as const } }
  return (
    <section className="lp6-hero" aria-labelledby="lp6-hero-h">
      <Ribbon className="lp6-ribbon" />
      <div className="lp6-hero-fade" aria-hidden />
      <div className="lp6-inner relative z-10 pb-20 pt-16 sm:pb-28 sm:pt-24 lg:pb-36 lg:pt-28">
        <motion.p {...rise(0)}>
          <Link href="/signup" className="lp6-badge">
            <span className="lp6-badge-new">New</span>
            <span className="lp6-gradient-text">Ready-made agents for Indian businesses</span>
            <ChevronRight className="h-3.5 w-3.5 text-[var(--l6-muted)]" aria-hidden />
          </Link>
        </motion.p>
        <h1 id="lp6-hero-h" className="lp6-h1 mt-6 max-w-[15ch]">
          AI receptionist that answers every call, in your language.
        </h1>
        <motion.p {...rise(0.15)} className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-[var(--l6-muted)] sm:text-[18px]">
          CallPlus picks up your phone and WhatsApp day and night, books appointments, calls people back when they ask, and rings your team with the transcript when a call needs a person.
        </motion.p>
        <motion.div {...rise(0.25)} className="mt-9 flex flex-wrap items-center gap-3">
          <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn">
            {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="#product" className="lp6-btn lp6-btn-light">
            See how it works <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </motion.div>
        <motion.p {...rise(0.35)} className="mt-5 text-[13px] text-[var(--l6-muted)]">
          10 free AI minutes. No card needed.
        </motion.p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 2. languages strip */

function LanguageStrip() {
  const row = [...LANGUAGES, ...LANGUAGES]
  return (
    <section aria-labelledby="lp6-lang-h" className="lp6-inner grid grid-cols-1 items-center gap-6 py-8 md:grid-cols-[220px_minmax(0,1fr)]">
      <h2 id="lp6-lang-h" className="text-[13.5px] leading-snug text-[var(--l6-muted)]">
        Speaks <b className="font-medium text-[var(--l6-ink)]">English and 10 Indian languages</b> aloud. Understands 22.
      </h2>
      <div className="lp6-marquee" role="list" aria-label="Languages it speaks">
        <div className="lp6-marquee-track">
          {row.map((l, i) => (
            <span key={i} role={i < LANGUAGES.length ? "listitem" : undefined} aria-hidden={i >= LANGUAGES.length || undefined} className="lp6-lang">
              <span lang={l.name === "English" ? "en" : undefined} className="text-[20px] font-medium">
                {l.native}
              </span>
              <span className="text-[11.5px] text-[var(--l6-muted)]">{l.name}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 3. what it is */

function WhatIs() {
  return (
    <section aria-labelledby="lp6-what-h" className="lp6-inner grid grid-cols-1 gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
      <FadeIn>
        <Kicker>What is CallPlus?</Kicker>
        <h2 id="lp6-what-h" className="sr-only">
          What is CallPlus?
        </h2>
        <p id="what-is-callplus" className="lp6-statement mt-5">
          {WHAT_IS}
        </p>
      </FadeIn>
      <FadeIn delay={0.1}>
        <figure className="lp6-photo relative">
          <Image src="/landing/human-receptionist.jpg" alt="Indian clinic receptionist managing calls and appointment bookings with CallPlus" width={1376} height={768} sizes="(min-width: 1024px) 460px, 100vw" className="h-auto w-full object-cover" />
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5 sm:inset-x-3 sm:bottom-3 sm:gap-2" aria-hidden>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/95 px-2.5 py-1 text-[10.5px] font-medium text-[var(--l6-ink)] shadow-md backdrop-blur-md sm:gap-2 sm:px-3 sm:py-1.5 sm:text-[11.5px]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 sm:h-2 sm:w-2" />
              Live call · Hindi · 0:24
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/95 px-2.5 py-1 text-[10.5px] font-medium text-[var(--l6-ink)] shadow-md backdrop-blur-md sm:px-3 sm:py-1.5 sm:text-[11.5px]">
              <CalendarCheck className="h-3 w-3 text-emerald-600 sm:h-3.5 sm:w-3.5" />
              Booked · WhatsApp sent
            </span>
          </div>
        </figure>
      </FadeIn>
    </section>
  )
}

/* ------------------------------------------------------------------ 4. what the agent does */

const USE_CASES: { key: string; label: string; icon: LucideIcon; title: string; body: string; points: string[]; mock: React.ReactNode }[] = [
  {
    key: "answer",
    label: "Answer every call",
    icon: PhoneCall,
    title: "Picks up on the first ring, in the caller’s language.",
    body: "Day and night, including Sundays. Callers can interrupt it, like they would a person, and it listens. Every call ends with a short summary.",
    points: ["Understands 22 Indian languages and English", "Switches language when the caller does", "Summary and transcript for every call"],
    mock: <CallsMock />,
  },
  {
    key: "book",
    label: "Book appointments",
    icon: CalendarCheck,
    title: "Checks your timings and books the slot.",
    body: "It knows your services, prices and opening hours, offers the free slots and saves the booking, then confirms it on WhatsApp.",
    points: ["Your services and prices, in plain words", "Offers only the free slots", "Confirmation and reminder sent for you"],
    mock: <BookingMock />,
  },
  {
    key: "follow",
    label: "Follow up on WhatsApp",
    icon: MessageSquare,
    title: "The follow-up goes out before the caller hangs up.",
    body: "Confirmations, reminders, directions and Razorpay pay links on WhatsApp or email, all in one inbox with the call.",
    points: ["WhatsApp ₹1.50 and email ₹0.20 a message", "Pay links with Razorpay", "Replies land in the same inbox"],
    mock: <WhatsAppMock />,
  },
  {
    key: "callback",
    label: "Call people back",
    icon: Clock,
    title: "“Call me in 5 minutes” means 5 minutes.",
    body: "When someone asks for a callback, it calls at that time, and tries again if nobody answers. Nothing waits on a sticky note.",
    points: ["Callbacks at the time the caller asked", "Retries when nobody answers", "Every attempt logged"],
    mock: <CallbackMock />,
  },
  {
    key: "handoff",
    label: "Hand off to your team",
    icon: PhoneForwarded,
    title: "When a call needs a person, your team’s phones ring.",
    body: "The first person to answer gets the full transcript, so the caller never has to repeat themselves.",
    points: ["Rings your team together", "Transcript and summary on screen", "The caller stays on the line"],
    mock: <HandoffMock />,
  },
  {
    key: "live",
    label: "Watch the live floor",
    icon: Mic,
    title: "See every call while it happens.",
    body: "Who is calling, in which language, and what the agent has done so far. Pause an agent or a campaign with one click.",
    points: ["Live calls and results", "Recording off until you turn it on", "Pause anything in one click"],
    mock: <LiveFloorMock />,
  },
]

function Product() {
  const [active, setActive] = React.useState(0)
  const panels = React.useRef<(HTMLDivElement | null)[]>([])

  React.useEffect(() => {
    const els = panels.current.filter(Boolean) as HTMLDivElement[]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i))
      },
      { rootMargin: "-45% 0px -50% 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section id="product" aria-labelledby="lp6-product-h" className="scroll-mt-16">
      <div className="lp6-inner pb-12 pt-20 sm:pt-28">
        <FadeIn>
          <TwoTone id="lp6-product-h" strong="Calls handled." soft="The agent books, follows up and calls back, so your team works on the rest." className="max-w-4xl" />
        </FadeIn>
      </div>
      <div className="lp6-inner grid grid-cols-1 gap-10 pb-24 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="What the agent does" className="hidden lg:block">
          <ol className="sticky top-28 space-y-1">
            {USE_CASES.map((u, i) => (
              <li key={u.key}>
                <a href={`#do-${u.key}`} aria-current={active === i ? "true" : undefined} className={cn("lp6-case-link", active === i && "lp6-case-link-on")}>
                  <u.icon className="h-4 w-4" aria-hidden /> {u.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="space-y-20 lg:space-y-32">
          {USE_CASES.map((u, i) => (
            <div
              key={u.key}
              id={`do-${u.key}`}
              data-i={i}
              ref={(el) => {
                panels.current[i] = el
              }}
              className="scroll-mt-28"
            >
              <FadeIn>
                <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--l6-brand)]">
                  <u.icon className="h-4 w-4" aria-hidden /> {u.label}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-10">
                  <h3 className="text-[24px] font-normal leading-tight tracking-[-0.02em] sm:text-[28px]">{u.title}</h3>
                  <div>
                    <p className="text-[15px] leading-relaxed text-[var(--l6-muted)]">{u.body}</p>
                    <ul className="mt-4 space-y-2 text-[14px]">
                      {u.points.map((p) => (
                        <li key={p} className="flex gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--l6-brand)]" strokeWidth={2.5} aria-hidden /> {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="lp6-stage mt-8">{u.mock}</div>
              </FadeIn>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 5. live from day one */

const PROMISES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Mic, title: "Interrupt it any time", body: "It stops, listens and answers, like a person would." },
  { icon: Clock, title: "Calls back on time", body: "At the minute the caller asked for, with retries." },
  { icon: PhoneForwarded, title: "Hands off with context", body: "Your team gets the transcript before they say hello." },
  { icon: Globe, title: "22 languages understood", body: "Hindi, Tamil, Bengali, Marathi and more, mixed with English." },
]

function LiveFromDayOne({ signedIn }: { signedIn: boolean }) {
  return (
    <section aria-labelledby="lp6-live-h">
      <div className="lp6-inner grid grid-cols-1 gap-6 pb-12 pt-20 sm:pt-28 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <FadeIn>
          <TwoTone id="lp6-live-h" strong="Live from day one." soft="Set it up in an afternoon and watch every call from one console." className="max-w-3xl" />
        </FadeIn>
        <FadeIn delay={0.1} className="flex flex-wrap gap-2">
          <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn">
            Set up your agent
          </Link>
          <Link href="/contact" className="lp6-btn lp6-btn-light">
            Book a demo
          </Link>
        </FadeIn>
      </div>
      <div className="lp6-inner pb-10">
        <FadeIn>
          <div className="lp6-stage lp6-stage-wide">
            <ConsoleMock />
          </div>
        </FadeIn>
      </div>
      <ol className="lp6-cells grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" aria-label="How it works">
        {STEPS.map((s, i) => (
          <li key={s.title} className="lp6-cell">
            <span className="lp6-step-num" aria-hidden>
              0{i + 1}
            </span>
            <p className="mt-6 text-[16px] font-medium">{s.title}</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{s.note}</p>
          </li>
        ))}
      </ol>
      <ul className="lp6-cells grid grid-cols-1 border-t-0 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map((p) => (
          <li key={p.title} className="lp6-cell">
            <p.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
            <p className="mt-4 text-[15px] font-medium">{p.title}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--l6-muted)]">{p.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------ 6. agent gallery */

const AGENT_PERSONAS: Record<string, { photo: string; persona: string; reply: string }> = {
  "Clinic receptionist": {
    photo: "/landing/agent-clinic.jpg",
    persona: "Ananya · Warm Hindi & English",
    reply: "Bilkul ji, Dr. Mehta ke paas shaam 5 baje slot free hai. Book kar doon?",
  },
  "Salon front desk": {
    photo: "/landing/agent-salon.jpg",
    persona: "Meera · Friendly Hinglish",
    reply: "Yes! Kal 2 pm pe Priya available hain. WhatsApp pe location bhej rahi hoon.",
  },
  "Property enquiry agent": {
    photo: "/landing/agent-advisor.jpg",
    persona: "Rohan · Clear & Consultative",
    reply: "Saturday 11 am site visit confirm hai — main aapko brochure aur pin bhej raha hoon.",
  },
  "Admissions counsellor": {
    photo: "/landing/human-receptionist.jpg",
    persona: "Kavya · Marathi & English",
    reply: "Demo class kal shaam 4 baje rakhi hai. Joining link WhatsApp par aa gaya hoga.",
  },
  "Restaurant order taker": {
    photo: "/landing/human-specialist-cta.jpg",
    persona: "Vikram · Tamil & English",
    reply: "Table for 4 at 8 pm is reserved under your name. See you tonight!",
  },
  "D2C support desk": {
    photo: "/landing/agent-support.jpg",
    persona: "Kabir · Calm & Helpful",
    reply: "Aapka order dispatch ho gaya hai — tracking link abhi SMS aur WhatsApp pe bheja.",
  },
  "Diagnostics lab desk": {
    photo: "/landing/agent-clinic.jpg",
    persona: "Sana · Bengali & Hindi",
    reply: "Morning 7 am home collection confirm hai. Fasting 10 ghante rakhna hoga.",
  },
  "Payment reminder caller": {
    photo: "/landing/agent-support.jpg",
    persona: "Arjun · Courteous & Clear",
    reply: "Namaste, aapki monthly invoice due hai — UPI pay link abhi WhatsApp kar raha hoon.",
  },
  "Service booking agent": {
    photo: "/landing/agent-advisor.jpg",
    persona: "Dev · Telugu & English",
    reply: "Technician kal subah 11 baje pahunch jayenge. Visit charge ₹299 rahega.",
  },
  "Hotel reservations": {
    photo: "/landing/agent-salon.jpg",
    persona: "Nisha · Warm Hospitality",
    reply: "Deluxe room 2 nights ke liye available hai, breakfast included. Hold kar doon?",
  },
}

function Agents({ signedIn }: { signedIn: boolean }) {
  const [cat, setCat] = React.useState("All")
  const [q, setQ] = React.useState("")
  const [previewRole, setPreviewRole] = React.useState<string | null>("Clinic receptionist")
  const query = q.trim().toLowerCase()
  const shown = AGENTS.filter(
    (a) => (cat === "All" || a.cats.includes(cat)) && (!query || `${a.role} ${a.does} ${a.tags.join(" ")}`.toLowerCase().includes(query)),
  )
  return (
    <section id="agents" aria-labelledby="lp6-agents-h" className="scroll-mt-16">
      <div className="lp6-inner pb-10 pt-20 sm:pt-28">
        <FadeIn>
          <TwoTone id="lp6-agents-h" strong="Pick an agent, tune it, put it to work." soft="Start from a ready-made agent for your kind of business." className="max-w-3xl" />
        </FadeIn>
        <FadeIn delay={0.08} className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
          <label className="lp6-search">
            <Search className="h-4 w-4 text-[var(--l6-muted)]" aria-hidden />
            <span className="sr-only">Search agents</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search agents, e.g. clinic or Hindi" type="search" />
          </label>
          <div role="group" aria-label="Filter by category" className="-mx-1 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {["All", ...CATEGORIES].map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn("lp6-chip shrink-0", cat === c && "lp6-chip-on")}>
                {c}
              </button>
            ))}
          </div>
        </FadeIn>
      </div>
      <div className="lp6-inner pb-24">
        <p className="sr-only" aria-live="polite">
          {shown.length} agents shown
        </p>
        <motion.ul layout className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((a) => {
              const p = AGENT_PERSONAS[a.role] ?? {
                photo: "/landing/human-receptionist.jpg",
                persona: "CallPlus Specialist",
                reply: "Sure, I can help with that right away.",
              }
              const isPreviewOpen = previewRole === a.role
              return (
                <motion.li
                  key={a.role}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                  className="lp6-agent"
                >
                  <div className="lp6-agent-art" style={{ ["--tint" as string]: a.tint }}>
                    <div className="relative shrink-0">
                      <div className="lp6-agent-avatar">
                        <Image src={p.photo} alt={p.persona} fill sizes="64px" className="object-cover" />
                      </div>
                      <span className="lp6-agent-pin" aria-hidden>
                        <a.icon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={cn("flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--l6-muted)]", a.badge && "pr-16")}>
                        <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
                        <span className="truncate">{p.persona}</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setPreviewRole(isPreviewOpen ? null : a.role)}
                        className="lp6-agent-bubble mt-1.5 max-w-full cursor-pointer text-left transition hover:ring-1 hover:ring-[var(--l6-line-strong)]"
                        aria-expanded={isPreviewOpen}
                      >
                        <span className="lp6-bars lp6-bars-sm shrink-0" aria-hidden>
                          <i />
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className="truncate">“{a.line}”</span>
                      </button>
                    </div>
                    {a.badge ? <span className="lp6-agent-badge">{a.badge}</span> : null}
                  </div>
                  <div className="p-5">
                    <AnimatePresence initial={false}>
                      {isPreviewOpen ? (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <div className="mb-3.5 rounded-xl border border-[var(--l6-line)] bg-[var(--l6-paper)] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[var(--l6-ink)]">
                            <span className="mr-1.5 inline-block rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-emerald-700">
                              AI reply
                            </span>
                            {p.reply}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                    <h3 className="text-[17px] font-medium">
                      <Link href={`/ai-agents/${agentSlugForRole(a.role)}`} className="hover:underline">
                        {a.role}
                      </Link>
                    </h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-[var(--l6-muted)]">{a.does}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {a.tags.map((t) => (
                        <span key={t} className="lp6-tag">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn lp6-btn-sm" aria-label={`Use the ${a.role} agent`}>
                        Use this agent
                      </Link>
                      <Link href={`/ai-agents/${agentSlugForRole(a.role)}`} className="lp6-btn lp6-btn-light lp6-btn-sm" aria-label={`Details of the ${a.role} agent`}>
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPreviewRole(isPreviewOpen ? null : a.role)}
                        className="ml-auto inline-flex min-h-[36px] items-center text-[12px] font-medium text-[var(--l6-muted)] underline-offset-4 hover:text-[var(--l6-ink)] hover:underline"
                      >
                        {isPreviewOpen ? "Hide reply" : "Hear reply"}
                      </button>
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
        <p className="mt-8 text-center">
          <Link href="/ai-agents" className="lp6-btn lp6-btn-light lp6-btn-sm">
            See every agent in detail <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </p>
        {shown.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-[var(--l6-muted)]">
            No ready-made agent matches that yet. You can build your own in plain words after you <Link href="/signup" className="underline">start free</Link>.
          </p>
        ) : null}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 7. channels */

const ORBIT: { label: string; node: React.ReactNode }[] = [
  { label: "WhatsApp", node: <WhatsAppMark className="h-6 w-6" /> },
  { label: "Phone calls", node: <Phone className="h-5 w-5" /> },
  { label: "Email", node: <Mail className="h-5 w-5" /> },
  { label: "Razorpay", node: <RazorpayMark className="h-5 w-5" /> },
  { label: "Website calls", node: <Globe className="h-5 w-5" /> },
  { label: "Webhooks", node: <Webhook className="h-5 w-5" /> },
  { label: "REST API", node: <Braces className="h-5 w-5" /> },
  { label: "Appointments", node: <CalendarCheck className="h-5 w-5" /> },
  { label: "Tickets", node: <Ticket className="h-5 w-5" /> },
  { label: "CRM leads", node: <Users className="h-5 w-5" /> },
  { label: "Campaigns", node: <Megaphone className="h-5 w-5" /> },
]

function Channels({ signedIn }: { signedIn: boolean }) {
  const left = ORBIT.slice(0, 6)
  const right = ORBIT.slice(6)
  const Icon = ({ o, i }: { o: (typeof ORBIT)[number]; i: number }) => (
    <li className={cn("lp6-orb", `lp6-float-${i % 3}`)} title={o.label}>
      <span aria-hidden>{o.node}</span>
      <span className="sr-only">{o.label}</span>
    </li>
  )
  return (
    <section aria-labelledby="lp6-channels-h" className="lp6-channels">
      <div className="lp6-inner relative grid grid-cols-1 items-center gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_minmax(0,560px)_1fr]">
        <ul className="lp6-orbit lp6-orbit-left">{left.map((o, i) => <Icon key={o.label} o={o} i={i} />)}</ul>
        <FadeIn className="text-center">
          <h2 id="lp6-channels-h" className="lp6-h2">
            Every channel connected. <span className="text-[var(--l6-soft)]">Nothing typed twice.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[15.5px] leading-relaxed text-[var(--l6-muted)]">
            Phone calls, WhatsApp, email, web chat and web forms in one inbox. Send results to your own systems with webhooks or the REST API.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn">
              Connect a number
            </Link>
            <Link href="/docs" className="lp6-btn lp6-btn-light">
              Read the API docs <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </FadeIn>
        <ul className="lp6-orbit lp6-orbit-right">{right.map((o, i) => <Icon key={o.label} o={o} i={i + 1} />)}</ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 8. trust */

function Trust() {
  return (
    <section aria-labelledby="lp6-trust-h">
      <div className="lp6-inner pb-12 pt-20 sm:pt-28">
        <FadeIn>
          <TwoTone id="lp6-trust-h" strong="Your calls stay yours." soft="Privacy and control built in from the first call." className="max-w-3xl" />
        </FadeIn>
      </div>
      <div className="lp6-cells grid grid-cols-1 md:grid-cols-3">
        <div className="lp6-cell">
          <div className="lp6-trust-art" aria-hidden>
            <div className="relative h-full w-full">
              {[0, 1, 2].map((i) => (
                <span key={i} className="lp6-ws" style={{ transform: `translate(${i * 18 - 18}px, ${i * -14 + 14}px)`, zIndex: 3 - i, opacity: 1 - i * 0.25 }}>
                  <Lock className="h-4 w-4" /> Workspace {i + 1}
                </span>
              ))}
            </div>
          </div>
          <h3 className="mt-6 text-[16px] font-medium">Every workspace is isolated</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">Your contacts, calls and transcripts are kept apart from every other business on CallPlus.</p>
        </div>
        <div className="lp6-cell">
          <div className="lp6-trust-art" aria-hidden>
            <div className="w-full max-w-[220px] space-y-2.5">
              {[
                { l: "Call recording", on: false },
                { l: "Transcripts", on: true },
                { l: "AI summaries", on: true },
              ].map((r) => (
                <span key={r.l} className="flex items-center justify-between rounded-xl border border-[var(--l6-line)] bg-white px-3 py-2 text-[12.5px]">
                  {r.l}
                  <span className={cn("lp6-switch", r.on && "lp6-switch-on")} />
                </span>
              ))}
            </div>
          </div>
          <h3 className="mt-6 text-[16px] font-medium">Recording is off until you turn it on</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">You decide what is recorded and kept. Nothing is switched on behind your back.</p>
        </div>
        <div className="lp6-cell">
          <div className="lp6-trust-art" aria-hidden>
            <div className="grid grid-cols-1 place-items-center gap-3">
              <span className="grid grid-cols-1 h-16 w-16 place-items-center rounded-2xl bg-[var(--l6-ink)] text-white shadow-lg">
                <ShieldCheck className="h-8 w-8" />
              </span>
              <span className="flex flex-wrap justify-center gap-1.5">
                <span className="lp6-tag">
                  <PauseCircle className="h-3 w-3" /> Pause agent
                </span>
                <span className="lp6-tag">
                  <PauseCircle className="h-3 w-3" /> Pause campaign
                </span>
              </span>
            </div>
          </div>
          <h3 className="mt-6 text-[16px] font-medium">Pause anything in one click</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">Stop an agent or an outbound campaign at once, from the console, whenever you need to.</p>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 9. pricing */

const inr = (v: number) => "₹" + v.toLocaleString("en-IN")

function Pricing({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="pricing" aria-labelledby="lp6-pricing-h" className="scroll-mt-16">
      <div className="lp6-inner pb-10 pt-20 sm:pt-28">
        <FadeIn>
          <TwoTone id="lp6-pricing-h" strong="AI call pricing, in rupees." soft="Slide to your usage. Pay only for what you use." className="max-w-3xl" />
        </FadeIn>
      </div>
      <PriceSlider signedIn={signedIn} />
      <div className="lp6-inner grid grid-cols-1 gap-4 py-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <p className="text-[14px] leading-relaxed text-[var(--l6-muted)]">
          <b className="font-medium text-[var(--l6-ink)]">Top up from {inr(MINUTE_TIERS[0].from)}.</b> Bigger top-ups lower the minute rate, down to {inr(MINUTE_TIERS[MINUTE_TIERS.length - 1].inbound)}. Email is ₹{MESSAGE_RATES.email.toFixed(2)} a message. Prices exclude 18% GST.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/pricing" className="lp6-btn lp6-btn-light lp6-btn-sm">
            See all rates
          </Link>
          <Link href="/contact" className="lp6-btn lp6-btn-light lp6-btn-sm">
            Enterprise: talk to us
          </Link>
        </div>
      </div>
    </section>
  )
}

/** The price slider, for /pricing. */
export function PricingPlans({ labelledBy }: { labelledBy: string }) {
  const signedIn = useSignedIn()
  return (
    <div aria-labelledby={labelledBy} role="group">
      <PriceSlider signedIn={signedIn} />
    </div>
  )
}

/* ------------------------------------------------------------------ 10. FAQ */

function Faq() {
  return (
    <section id="faq" aria-labelledby="lp6-faq-h" className="lp6-inner grid grid-cols-1 scroll-mt-16 gap-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
      <FadeIn>
        <h2 id="lp6-faq-h" className="lp6-h2">
          Questions, <span className="text-[var(--l6-soft)]">answered.</span>
        </h2>
        <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[var(--l6-muted)]">Languages, prices, and what happens when a call needs a person.</p>
        <Link href="/answers" className="lp6-btn lp6-btn-light lp6-btn-sm mt-6">
          More answers <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </FadeIn>
      <FadeIn delay={0.08} className="lp6-faq">
        <Accordion items={HOME_FAQ} idPrefix="lp6-faq" />
      </FadeIn>
    </section>
  )
}

/* ------------------------------------------------------------------ 11. CTA */

function Closing({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion()
  return (
    <section aria-labelledby="lp6-cta-h" className="lp6-cta">
      <div className="lp6-inner relative grid grid-cols-1 items-center gap-10 py-20 sm:py-28 md:grid-cols-[minmax(0,1fr)_auto]">
        <FadeIn className="text-center md:text-left">
          <h2 id="lp6-cta-h" className="lp6-h1 !text-[clamp(2.2rem,5.4vw,4rem)]">
            Never miss a call <span className="text-[var(--l6-soft)]">again.</span>
          </h2>
          <p className="mt-5 text-[16px] text-[var(--l6-muted)]">Start free with 10 AI minutes. No card needed.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn">
              {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/contact" className="lp6-btn lp6-btn-light">
              Talk to us
            </Link>
          </div>
        </FadeIn>
        <motion.div
          className="mx-auto w-[170px] sm:w-[210px]"
          initial={reduced ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 110, damping: 15 }}
        >
          <div className="lp6-float-0 overflow-hidden rounded-3xl border border-[var(--l6-line)] bg-white p-1.5 shadow-[0_24px_40px_-20px_rgba(17,18,20,0.22)]">
            <Image src="/landing/human-specialist-cta.jpg" alt="Friendly CallPlus call specialist ready to answer" width={600} height={800} sizes="210px" className="h-auto w-full rounded-2xl object-cover" />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ footer */

const FOOTER_COLS = [
  { title: "Product", links: [{ href: "/pricing", label: "Pricing" }, { href: "/docs", label: "API docs" }, { href: "/answers", label: "Answers" }] },
  { title: "Company", links: [{ href: "/about", label: "About" }, { href: "/contact", label: "Contact" }] },
  { title: "Legal", links: [{ href: "/security", label: "Security" }, { href: "/terms", label: "Terms" }, { href: "/privacy", label: "Privacy" }] },
]

function Footer({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="lp6-footer">
      <div className="lp6-inner grid grid-cols-1 gap-10 pb-10 pt-16 md:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
        <div>
          <Logo className="text-white [&>span]:bg-white [&>span]:text-[var(--l6-ink)]" />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/60">AI receptionist for Indian businesses. CallPlus is a product of Autobot360.</p>
          <Link href={signedIn ? "/dashboard" : "/signup"} className="lp6-btn lp6-btn-white lp6-btn-sm mt-6">
            {signedIn ? "Open console" : "Start free"}
          </Link>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOTER_COLS.map((c) => (
            <div key={c.title}>
              <p className="text-[12.5px] font-medium uppercase tracking-wider text-white/40">{c.title}</p>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-white/75 hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="lp6-inner flex flex-col gap-2 border-t border-white/10 py-6 text-[12.5px] text-white/50 sm:flex-row sm:justify-between">
        <span>© {new Date().getFullYear()} Autobot360. All rights reserved.</span>
        <span>Prices in rupees, excluding 18% GST.</span>
      </div>
      <p className="lp6-wordmark" aria-hidden>
        CallPlus
      </p>
    </footer>
  )
}

/* ------------------------------------------------------------------ page */

export function LandingV6({ signedIn }: { signedIn: boolean }) {
  return (
    // theme-paper: the landing stays light even when the visitor's system is dark.
    <div className="lp6 theme-paper">
      <a href="#main" className="lp6-skip">
        Skip to content
      </a>
      <div className="lp6-frame">
        <Announcement />
        <Navbar signedIn={signedIn} />
        <main id="main">
          <Hero signedIn={signedIn} />
          <Rule />
          <LanguageStrip />
          <Rule />
          <WhatIs />
          <Rule />
          <Product />
          <Rule />
          <LiveFromDayOne signedIn={signedIn} />
          <Agents signedIn={signedIn} />
          <Rule />
          <Channels signedIn={signedIn} />
          <Rule />
          <Trust />
          <Pricing signedIn={signedIn} />
          <Rule />
          <Faq />
          <Rule />
          <Closing signedIn={signedIn} />
        </main>
        <Footer signedIn={signedIn} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ shell for other public pages */

/** The v6 announcement bar, navbar and footer around any public page. */
/** True once mounted with a stored session; false during SSR so the first paint matches. */
function useSignedIn() {
  const accessToken = useAuthStore((st) => st.accessToken)
  const [mounted, setMounted] = React.useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- trust the persisted session only after mount
  React.useEffect(() => setMounted(true), [])
  return mounted && Boolean(accessToken)
}

export function V6Shell({ children }: { children: React.ReactNode }) {
  const signedIn = useSignedIn()
  return (
    <div className="lp6 theme-paper">
      <a href="#main" className="lp6-skip">
        Skip to content
      </a>
      <div className="lp6-frame">
        <Announcement />
        <Navbar signedIn={signedIn} />
        <main id="main">{children}</main>
        <Footer signedIn={signedIn} />
      </div>
    </div>
  )
}
