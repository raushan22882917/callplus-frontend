"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  Globe,
  GraduationCap,
  Headphones,
  IndianRupee,
  Lock,
  Menu,
  MessageCircle,
  Phone,
  PhoneForwarded,
  Play as PlayIcon,
  Plus,
  Radio,
  Scissors,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Store,
  Users,
  UtensilsCrossed,
  Volume2,
  Wrench,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import "./landing-v2.css"
import { Marquee } from "@/components/ui/marquee"
import { MetaMark, RazorpayMark, TwilioMark, WhatsAppMark } from "../brand-marks"
import { TIERS } from "../pricing"
import { FAQS } from "@/lib/faq-data"
import { homeJsonLd } from "@/lib/seo"
import { estimate, MESSAGE_RATES, MINUTE_TIERS, type Usage, OWN_LINE_RATE, ABROAD_RATE } from "@/lib/rates"

/* The marketing page: clean white, one blue accent, left-aligned type, bordered cards and a product
   window under the hero. Every word is CallPlus's own. */

const BLUE = "bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.18)_inset,0_6px_20px_-6px_rgba(43,132,255,0.7)] hover:from-[#5cb2ff] hover:to-[#3a8fff]"
const GHOST = "bg-zinc-100 text-zinc-900 ring-1 ring-zinc-200 hover:bg-zinc-200"
const CARD = "rounded-2xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300"

function Wrap({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("mx-auto w-full max-w-[1200px] scroll-mt-20 px-5 sm:px-8", className)}>
      {children}
    </section>
  )
}

function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [shown, setShown] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setShown(true)
      return
    }
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (setShown(true), io.disconnect()), { rootMargin: "0px 0px -8% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={cn("min-w-0 transition-all duration-700 ease-out", shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0", className)} style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}>
      {children}
    </div>
  )
}

function useInView(margin = "0px 0px -10% 0px") {
  const ref = React.useRef<HTMLDivElement>(null)
  const [inView, setInView] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") {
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

function usePrefersReducedMotion() {
  return React.useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)")
      m.addEventListener("change", cb)
      return () => m.removeEventListener("change", cb)
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}

/** Children appear one after another once the group scrolls into view (see landing-v2.css). */
function Seq({ children, className, fast, as: Tag = "div" }: { children: React.ReactNode; className?: string; fast?: boolean; as?: "div" | "ul" }) {
  const [ref, inView] = useInView()
  return (
    <Tag ref={ref as React.RefObject<never>} data-play={inView} className={cn("lp2-seq", fast && "lp2-fast", className)}>
      {children}
    </Tag>
  )
}

/** Marks a region as on screen so CSS inside it can start its animations. */
function Play({ children, className }: { children: React.ReactNode; className?: string }) {
  const [ref, inView] = useInView()
  return (
    <div ref={ref} data-play={inView} className={className}>
      {children}
    </div>
  )
}

/** True on a mouse or trackpad. Touch screens get no tilt: there is no pointer to follow. */
function canHover() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * Leans an element toward the pointer by writing CSS variables on it: --rx / --ry (degrees),
 * --px / --py (-1 to 1, for layers that drift) and --gx / --gy / --gxp (where the light falls).
 * No React state, so moving the mouse never re-renders.
 */
function useTilt<T extends HTMLElement>(max = 6) {
  const raf = React.useRef(0)
  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<T>) => {
      if (e.pointerType !== "mouse" || !canHover()) return
      const el = e.currentTarget
      const { clientX, clientY } = e
      cancelAnimationFrame(raf.current)
      raf.current = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const x = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
        const y = Math.min(1, Math.max(0, (clientY - r.top) / r.height))
        el.dataset.pointer = "true"
        el.style.setProperty("--ry", `${((x - 0.5) * 2 * max).toFixed(2)}deg`)
        el.style.setProperty("--rx", `${((0.5 - y) * 2 * max).toFixed(2)}deg`)
        el.style.setProperty("--px", ((x - 0.5) * 2).toFixed(3))
        el.style.setProperty("--py", ((y - 0.5) * 2).toFixed(3))
        el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`)
        el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`)
        el.style.setProperty("--gxp", (100 - x * 100).toFixed(1))
        el.style.setProperty("--mx", `${clientX - r.left}px`)
        el.style.setProperty("--my", `${clientY - r.top}px`)
      })
    },
    [max],
  )
  const onPointerLeave = React.useCallback((e: React.PointerEvent<T>) => {
    cancelAnimationFrame(raf.current)
    const el = e.currentTarget
    delete el.dataset.pointer
    for (const v of ["--rx", "--ry", "--px", "--py"]) el.style.removeProperty(v)
  }, [])
  React.useEffect(() => () => cancelAnimationFrame(raf.current), [])
  return { onPointerMove, onPointerLeave }
}

/**
 * Writes --p on the element: 0 while its top edge sits at the bottom of the window, 1 once it has
 * risen to `end` of the way up. Only listens while the element is near the screen.
 */
function useScrollProgress<T extends HTMLElement>(end = 0.55) {
  const ref = React.useRef<T>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1")
      return
    }
    let raf = 0
    const update = () => {
      raf = 0
      const top = el.getBoundingClientRect().top
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, (vh - top) / (vh * end)))
      el.style.setProperty("--p", p.toFixed(3))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    let listening = false
    const listen = (on: boolean) => {
      if (on === listening) return
      listening = on
      if (on) {
        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("resize", onScroll)
      } else {
        window.removeEventListener("scroll", onScroll)
        window.removeEventListener("resize", onScroll)
      }
    }
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => { listen(e.isIntersecting); update() }, { rootMargin: "20% 0px" })
    if (io) io.observe(el)
    else listen(true)
    return () => {
      io?.disconnect()
      listen(false)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [end])
  return ref
}

/** Three bouncing dots shown for a moment before a reply. Hidden from assistive technology. */
function Typing({ me }: { me?: boolean }) {
  return (
    <div className={cn("lp2-typing", me && "lp2-me")} aria-hidden>
      <span><i /><i /><i /></span>
    </div>
  )
}

/** Counts up to a number the first time it is seen. The final value is in the markup from the start. */
function CountUp({ to, decimals = 0, prefix = "", suffix = "" }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const [ref, inView] = useInView("0px 0px -5% 0px")
  const reduced = usePrefersReducedMotion()
  const [v, setV] = React.useState<number | null>(null)
  React.useEffect(() => {
    if (!inView || reduced) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1300)
      setV(to * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduced, to])
  const shown = v === null || reduced ? to : v
  return (
    <span ref={ref as React.RefObject<HTMLSpanElement>} className="tabular-nums">
      {prefix}{shown.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}
    </span>
  )
}

/** A number that glides to its new value when it changes, like a price that follows a slider. */
function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const reduced = usePrefersReducedMotion()
  const [shown, setShown] = React.useState(value)
  const from = React.useRef(value)
  React.useEffect(() => {
    if (reduced) {
      from.current = value
      return
    }
    const start = from.current
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 350)
      const cur = start + (value - start) * (1 - Math.pow(1 - k, 3))
      setShown(cur)
      from.current = cur
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, reduced])
  return <>{format(reduced ? value : shown)}</>
}

/** Two or more choices with a pill that slides under the chosen one. */
function Segmented<T extends string | boolean>({ label, value, options, onChange, className }: { label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void; className?: string }) {
  const index = Math.max(0, options.findIndex((o) => o.v === value))
  return (
    <div role="group" aria-label={label} className={cn("relative mx-auto grid w-fit rounded-lg bg-zinc-100 p-1 text-[13px] ring-1 ring-zinc-200", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span aria-hidden className="absolute bottom-1 left-1 top-1 rounded-md bg-zinc-900 shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }} />
      {options.map((o) => (
        <button key={o.l} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={cn("relative z-10 min-h-9 whitespace-nowrap rounded-md px-4 py-1.5 font-medium transition-colors", value === o.v ? "text-white" : "text-zinc-500 hover:text-zinc-900")}>
          {o.l}
        </button>
      ))}
    </div>
  )
}

function Heading({ title, sub, center }: { title: string; sub?: string; center?: boolean }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <h2 className="text-[clamp(30px,4.4vw,48px)] font-medium leading-[1.08] tracking-[-0.03em] !text-zinc-900">{title}</h2>
      {sub ? <p className="mt-4 text-[16px] leading-relaxed text-zinc-600">{sub}</p> : null}
    </div>
  )
}

/* ── Navigation ─────────────────────────────────────────────────────────────────────────────────── */

const NAV = [
  { label: "Product", href: "#features" },
  { label: "How it works", href: "#how" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "Answers", href: "/answers" },
]

function Nav({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState<string>("")
  const barRef = React.useRef<HTMLDivElement>(null)

  // The thin progress line under the header follows the scroll position.
  React.useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      barRef.current?.style.setProperty("--p", String(max > 0 ? Math.min(1, window.scrollY / max) : 0))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  // Which section is on screen, for the underline in the menu.
  React.useEffect(() => {
    const ids = NAV.filter((l) => l.href.startsWith("#")).map((l) => l.href.slice(1))
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e)
    if (!els.length || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id)
      },
      { rootMargin: "-45% 0px -50% 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-xl">
      <div className="relative">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-zinc-900">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff]">
              <Phone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
            </span>
            CallPlus<sup className="ml-0.5 text-[9px] font-semibold">®</sup>
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-8 text-[14px] text-zinc-600 md:flex">
            {NAV.map((l) => (
              <a key={l.href} href={l.href} className={cn("relative inline-flex items-center gap-1 py-1 transition-colors hover:text-zinc-900", active === l.href.slice(1) && "text-zinc-900")}>
                {l.label}
                {l.label === "Product" ? <ChevronDown className="h-3.5 w-3.5 opacity-70" /> : null}
                <span aria-hidden className={cn("absolute -bottom-0.5 left-0 h-px w-full origin-left bg-[#2b84ff] transition-transform duration-300", active === l.href.slice(1) ? "scale-x-100" : "scale-x-0")} />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 text-[14px] sm:gap-3">
            {!signedIn && (
              <Link href="/login" className="hidden px-2 py-2 text-zinc-600 transition-colors hover:text-zinc-900 sm:block">
                Login
              </Link>
            )}
            <Link href={signedIn ? "/dashboard" : "/signup"} className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition", BLUE)}>
              {signedIn ? "Open console" : "Try for free"} <ArrowRight className="lp2-btn-arrow h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
              className="grid h-11 w-11 place-items-center rounded-lg text-zinc-700 transition hover:bg-zinc-100 md:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <div id="mobile-menu" data-open={open} className="lp2-menu md:hidden" aria-hidden={!open}>
          <div>
            <nav aria-label="Menu" className="mx-auto flex max-w-[1200px] flex-col px-5 pb-4 sm:px-8">
              {NAV.map((l) => (
                <a key={l.href} href={l.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className={cn("flex min-h-12 items-center justify-between border-t border-zinc-100 text-[15px] text-zinc-700", active === l.href.slice(1) && "font-medium text-zinc-900")}>
                  {l.label}
                  <ArrowRight className="h-4 w-4 text-zinc-400" />
                </a>
              ))}
              {!signedIn && (
                <Link href="/login" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-t border-zinc-100 text-[15px] text-zinc-700">
                  Login
                </Link>
              )}
            </nav>
          </div>
        </div>
        <div ref={barRef} aria-hidden className="lp2-progress" />
      </div>
    </header>
  )
}

/* ── Hero: Clean, Animated 3D AI Call Center Showcase ────────────────────────────────────────────── */

type HeroTabKey = "command" | "receptionist" | "network" | "video"

const HERO_MODES = [
  { key: "command" as const, label: "AI Command Center", icon: Headphones, img: "/hero/callcenter-3d-command-center.jpg" },
  { key: "receptionist" as const, label: "AI Receptionist Avatar", icon: Bot, img: "/hero/callcenter-3d-ai-receptionist.jpg" },
  { key: "network" as const, label: "Voice Telephony Mesh", icon: Globe, img: "/hero/callcenter-3d-telephony-network.jpg" },
  { key: "video" as const, label: "Live System Demo", icon: PlayIcon, img: "" },
]

interface SampleCall {
  lang: string
  callerName: string
  callerLocation: string
  callerQuery: string
  aiReply: string
  actionPill: string
}

const SAMPLE_CALLS: SampleCall[] = [
  {
    lang: "Hindi",
    callerName: "Rajesh Sharma",
    callerLocation: "Mumbai",
    callerQuery: "नमस्ते! क्या कल दोपहर 2 बजे डॉ. गुप्ता का अपॉइंटमेंट मिल सकता है?",
    aiReply: "नमस्ते राजेश जी! कल दोपहर 2:00 PM का स्लॉट बिल्कुल खाली है। मैंने इसे आपके लिए होल्ड कर दिया है। क्या मैं कन्फर्म कर दूँ?",
    actionPill: "WhatsApp confirmation dispatched automatically",
  },
  {
    lang: "English",
    callerName: "Asha Nair",
    callerLocation: "Bengaluru",
    callerQuery: "Hi! I wanted to check the pricing for the full salon rejuvenation package.",
    aiReply: "Hello Asha! The Full Rejuvenation package is ₹2,499 including hair spa and facial. Would you like me to reserve a slot for this weekend?",
    actionPill: "Package brochure & location link sent to WhatsApp",
  },
  {
    lang: "Tamil",
    callerName: "Karthik S.",
    callerLocation: "Chennai",
    callerQuery: "வணக்கம், நாளை மாலை சர்வீஸ் சென்டரில் கார் விட முடியுமா?",
    aiReply: "வணக்கம் கார்த்திக்! நாளை மாலை 4:30 மணிக்கு முன்பதிவு கிடைக்கிறது. உங்கள் வாகன விவரங்களை சேமித்துவிட்டேன்.",
    actionPill: "Service booking token #CN-409 generated",
  },
  {
    lang: "Telugu",
    callerName: "Priya Rao",
    callerLocation: "Hyderabad",
    callerQuery: "నమస్కారం! రేపు ఉదయం 11 గంటలకు సైట్ విజిట్ కోసం స్లాట్ ఉందా?",
    aiReply: "నమస్కారం ప్రియ గారు! రేపు ఉదయం 11:00 AMకి సైట్ విజిట్ స్లాట్ అందుబాటులో ఉంది. లొకేషన్ పిన్ మీకు వాట్సాప్‌లో పంపుతున్నాను.",
    actionPill: "Site coordinates & agent details shared instantly",
  },
]

/** The hero's background video: silent, looping, and started from code. */
function HeroVideo() {
  const ref = React.useRef<HTMLVideoElement>(null)
  React.useEffect(() => {
    const v = ref.current
    if (!v) return
    v.muted = true
    v.defaultMuted = true
    v.setAttribute("muted", "")
    const start = () => {
      v.play().catch(() => {})
    }
    start()
    const onVisible = () => document.visibilityState === "visible" && start()
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("pointerdown", start, { once: true })
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("pointerdown", start)
    }
  }, [])
  return (
    <video
      ref={ref}
      className="absolute inset-0 h-full w-full select-none object-cover object-center"
      src="/hero/scene-hd.mp4"
      poster="/hero/poster-full.jpg"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      disablePictureInPicture
      controls={false}
      tabIndex={-1}
    />
  )
}

function Hero({ signedIn }: { signedIn: boolean }) {
  const [activeTab, setActiveTab] = React.useState<HeroTabKey>("command")
  const [activeCallIdx, setActiveCallIdx] = React.useState(0)
  const currentCall = SAMPLE_CALLS[activeCallIdx]
  const stageRef = useScrollProgress<HTMLDivElement>(0.6)
  const tilt = useTilt<HTMLDivElement>(2.5)

  return (
    <section className="relative overflow-hidden pt-10 pb-12 sm:pt-16 sm:pb-20 lp2-hero-ambient">
      <div className="pointer-events-none absolute inset-0 lp2-grid-bg [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]" />

      <Wrap className="relative z-10 text-center">
        {/* Animated Announcement Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/90 bg-sky-50/80 px-3.5 py-1 text-[12.5px] font-medium text-sky-800 shadow-xs backdrop-blur-md transition-all hover:bg-sky-100/90">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
          </span>
          <span className="flex items-center gap-1.5 font-medium tracking-tight">
            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
            Next-Gen Voice AI Receptionist · 22 Indian Languages
          </span>
        </div>

        {/* Hero Title */}
        <h1
          id="what-is-callplus"
          className="mx-auto mt-6 max-w-4xl text-[36px] font-semibold tracking-[-0.035em] text-zinc-950 sm:text-[52px] md:text-[62px] sm:leading-[1.1] leading-[1.14]"
          style={{ textWrap: "balance" }}
        >
          The AI Call Center That{" "}
          <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Never Sleeps.
          </span>
        </h1>

        {/* Hero Subtitle */}
        <p
          className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-zinc-600 sm:text-[17.5px]"
          style={{ textWrap: "balance" }}
        >
          Answers every incoming phone call in under a second. Understands accents across 22 Indian languages, handles bookings, resolves inquiries from your documents, and syncs over WhatsApp.
        </p>

        {/* Hero CTA buttons */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={signedIn ? "/dashboard" : "/signup"}
            className={cn("lp2-sheen inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-7 py-3 text-[15px] font-medium transition shadow-md", BLUE)}
          >
            {signedIn ? "Open console" : "Start free · 10 mins free"}
            <ArrowRight className="lp2-btn-arrow h-4 w-4" />
          </Link>
          <a
            href="#live-call-preview"
            className={cn("inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 py-3 text-[15px] font-medium transition", GHOST)}
          >
            <Radio className="h-4 w-4 text-sky-600" />
            Simulate live call
          </a>
        </div>

        {/* Trust bullets */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-emerald-600" /> No credit card needed
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-emerald-600" /> Connects with Exotel & Twilio
          </span>
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-emerald-600" /> &lt;300ms voice response
          </span>
        </div>

        {/* ── 3D Interactive Stage Showcase ── */}
        <div id="live-call-preview" className="mt-10 text-left">
          {/* Stage Tab Controller */}
          {/* One row: it scrolls sideways on a phone instead of stacking into a tall pill. */}
          <div className="mx-auto mb-4 flex w-fit max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-zinc-200/90 bg-white/95 p-1.5 shadow-xs backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {HERO_MODES.map((mode) => {
              const Icon = mode.icon
              const active = activeTab === mode.key
              return (
                <button
                  key={mode.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(mode.key)}
                  className={cn(
                    "inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b84ff]/60",
                    active
                      ? "bg-zinc-900 text-white shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {mode.label}
                </button>
              )
            })}
          </div>

          {/* Master 3D viewport: tipped back below the fold, settling flat as it scrolls up, with a slight lean toward the pointer. */}
          <div ref={stageRef} {...tilt} className="lp2-stage relative mx-auto w-full max-w-[1120px]">
            <div className="lp2-stage-frame relative">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-[#070b16] shadow-[0_40px_100px_-30px_rgba(15,23,42,0.55),0_0_0_1px_rgba(255,255,255,0.06)_inset]">
              {/* Visual Background (3D image or Video) */}
              {activeTab === "video" ? (
                <HeroVideo />
              ) : (
                <div className="relative h-full w-full">
                  {HERO_MODES.filter((m) => m.key !== "video").map((mode) => (
                    <div
                      key={mode.key}
                      className={cn(
                        "absolute inset-0 transition-opacity duration-700 ease-in-out",
                        activeTab === mode.key ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                      )}
                    >
                      <Image
                        src={mode.img}
                        alt={mode.label}
                        fill
                        priority={mode.key === "command"}
                        className="object-cover object-center"
                        sizes="(max-width: 1200px) 100vw, 1120px"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070b16]/95 via-[#070b16]/30 to-transparent" />
                    </div>
                  ))}
                </div>
              )}

              {/* Floating Telemetry Chips */}
              <div className="pointer-events-none absolute left-4 top-4 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-[12px] text-zinc-300 backdrop-blur-md sm:flex">
                <Activity className="h-3.5 w-3.5 text-sky-400" />
                <span>Voice Engine Latency: <strong className="font-semibold text-white">280ms</strong></span>
              </div>

              <div className="pointer-events-none absolute right-4 top-4 z-20 hidden items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-[12px] text-zinc-300 backdrop-blur-md sm:flex">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span>Inbound Queue: <strong className="font-semibold text-emerald-300">0 Waiting · 100% Picked</strong></span>
              </div>
                {/* A soft light that follows the pointer across the glass. */}
                <div aria-hidden className="lp2-shine pointer-events-none absolute inset-0 z-[15]" />
              </div>
              <div className="relative z-20 mt-3 rounded-xl border border-white/15 bg-zinc-950/90 p-4 text-white shadow-2xl backdrop-blur-xl sm:absolute sm:bottom-6 sm:right-6 sm:mt-0 sm:w-[420px] sm:max-w-[calc(100%-3rem)]">
                {/* Card Header: Live Call Status */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-emerald-400 uppercase">Live Call · Active (00:46)</p>
                      <p className="text-[13px] font-medium text-zinc-200">{currentCall.callerName} · {currentCall.callerLocation}</p>
                    </div>
                  </div>

                  {/* Animated Audio Equalizer Bars */}
                  <div className="flex h-6 items-end gap-1 px-2 py-1 rounded bg-white/5 border border-white/10" aria-hidden>
                    {[45, 90, 60, 100, 75, 40, 85, 50, 95, 30].map((h, i) => (
                      <span
                        key={i}
                        className="lp2-audio-bar w-1 rounded-full bg-gradient-to-t from-sky-500 to-cyan-300"
                        style={{
                          height: `${h}%`,
                          animationDelay: `${i * 120}ms`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Language Switcher Row */}
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Language:</span>
                  <div className="flex gap-1">
                    {SAMPLE_CALLS.map((call, idx) => (
                      <button
                        key={call.lang}
                        type="button"
                        aria-pressed={idx === activeCallIdx}
                        onClick={() => setActiveCallIdx(idx)}
                        className={cn(
                          "min-h-7 rounded px-2 py-0.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-300",
                          idx === activeCallIdx
                            ? "bg-sky-500 text-white shadow-xs"
                            : "bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white"
                        )}
                      >
                        {call.lang}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Dialogue Exchange */}
                <div key={activeCallIdx} className="lp2-enter mt-3 space-y-2 text-[12.5px] leading-snug" aria-live="polite">
                  <div className="flex items-start gap-2">
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-400 uppercase">Caller</span>
                    <p className="text-zinc-200">{currentCall.callerQuery}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 uppercase">AI Voice</span>
                    <p className="text-sky-100 font-normal">{currentCall.aiReply}</p>
                  </div>
                </div>

                {/* Automated WhatsApp Followup Confirmation */}
                <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/50 px-2.5 py-1.5 text-[11.5px] text-emerald-300">
                  <WhatsAppMark className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{currentCall.actionPill}</span>
                </div>
              </div>
            </div>

            {/* Cards that sit in front of the window and drift against the pointer, so the scene has depth. */}
            <div aria-hidden className="lp2-layer pointer-events-none absolute -left-10 top-[30%] z-30 hidden xl:block" style={{ ["--depth" as string]: 14 }}>
              <div className="lp2-float-card flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white/95 px-3.5 py-2.5 text-[12.5px] text-zinc-700 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] backdrop-blur">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-600"><PhoneForwarded className="h-3.5 w-3.5" /></span>
                <span><span className="block font-medium text-zinc-900">Callback scheduled</span><span className="tabular-nums text-zinc-500">Today · 4:35 PM</span></span>
              </div>
            </div>
            <div aria-hidden className="lp2-layer pointer-events-none absolute -left-14 bottom-[16%] z-30 hidden xl:block" style={{ ["--depth" as string]: 24 }}>
              <div className="lp2-float-card-delayed flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white/95 px-3.5 py-2.5 text-[12.5px] text-zinc-700 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.45)] backdrop-blur">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Check className="h-3.5 w-3.5" strokeWidth={2.5} /></span>
                <span><span className="block font-medium text-zinc-900">Appointment booked</span><span className="tabular-nums text-zinc-500">Fri · 4:00 PM · WhatsApp sent</span></span>
              </div>
            </div>
          </div>
        </div>
      </Wrap>
    </section>
  )
}

/* ── Under the hero: key metrics ─────────────────────────────────────────────────────────────────── */

function HeroBar() {
  const stats: { label: string; el: React.ReactNode }[] = [
    { label: "Indian languages understood", el: <CountUp to={22} /> },
    { label: "Languages spoken aloud", el: <CountUp to={11} /> },
    { label: "Free AI minutes, no card", el: <CountUp to={10} /> },
    { label: "Browser calls, per minute", el: <CountUp to={OWN_LINE_RATE} decimals={2} prefix="₹" /> },
  ]
  return (
    <Wrap className="relative z-10 -mt-6 sm:-mt-8">
      <Reveal>
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_20px_50px_-25px_rgba(24,24,27,0.1)] sm:p-6">
          <Play>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
              {stats.map((st, i) => (
                <div key={st.label} className="flex flex-col md:border-r md:border-zinc-100 md:pr-4 md:last:border-r-0">
                  <dt className="order-2 mt-2 text-[13px] leading-snug text-zinc-500">
                    {st.label}
                    <span aria-hidden className="lp2-bar mt-3 block max-w-[120px]" style={{ ["--i" as string]: i }} />
                  </dt>
                  <dd className="order-1 text-[28px] font-semibold leading-none tracking-[-0.03em] text-zinc-900 sm:text-[34px]">{st.el}</dd>
                </div>
              ))}
            </dl>
          </Play>
        </div>
      </Reveal>
    </Wrap>
  )
}

/** A button bar that slides up on phones once the hero is behind you, and steps aside at the end of the page. */
function StickyCta({ signedIn }: { signedIn: boolean }) {
  const [show, setShow] = React.useState(false)
  const [atEnd, setAtEnd] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setShow(window.scrollY > Math.max(480, window.innerHeight * 0.7))
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  React.useEffect(() => {
    const el = document.getElementById("final-cta")
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting), { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const visible = show && !atEnd
  return (
    <div data-show={visible} aria-hidden={!visible} className="lp2-sticky fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/90 px-4 pt-3 backdrop-blur-xl md:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <Link href={signedIn ? "/dashboard" : "/signup"} tabIndex={visible ? 0 : -1} className={cn("inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-medium transition", BLUE)}>
        {signedIn ? "Open console" : "Start free · 10 minutes on us"} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

/* ── Works with ─────────────────────────────────────────────────────────────────────────────────── */

/* Where each tool sits around the hub, in the 1000 × 340 drawing the wires use. */
const HUB = { x: 500, y: 170 }
const NODES = [
  { x: 150, y: 60 },
  { x: 150, y: 170 },
  { x: 150, y: 280 },
  { x: 850, y: 60 },
  { x: 850, y: 170 },
  { x: 850, y: 280 },
]

function WorksWith() {
  const items = [
    { name: "WhatsApp", what: "Messages", el: <WhatsAppMark colored={false} className="h-5 w-5" /> },
    { name: "Exotel", what: "Indian numbers", el: <Phone className="h-4 w-4" strokeWidth={2} /> },
    { name: "Twilio", what: "Global numbers", el: <TwilioMark colored={false} className="h-5 w-5" /> },
    { name: "Meta", what: "Business account", el: <MetaMark colored={false} className="h-5 w-5" /> },
    { name: "Razorpay", what: "Payments", el: <RazorpayMark colored={false} className="h-4 w-4" /> },
    { name: "Sarvam AI", what: "Indian voices", el: <Volume2 className="h-4 w-4" strokeWidth={2} /> },
  ]
  // A wire leaves the near edge of a tile and curves into the side of the hub.
  const wire = (n: { x: number; y: number }) => {
    const left = n.x < HUB.x
    const x0 = left ? n.x + 110 : n.x - 110
    const x1 = left ? HUB.x - 78 : HUB.x + 78
    const mid = (x0 + x1) / 2
    return `M ${x0} ${n.y} C ${mid} ${n.y}, ${mid} ${HUB.y}, ${x1} ${HUB.y}`
  }
  return (
    <Wrap className="mt-20 text-center">
      <Reveal>
        <p className="text-[15px] text-zinc-600">Works with the tools you already use.</p>
        <p className="mt-1 text-[15px] text-zinc-500">Connect your own Exotel or Twilio numbers, WhatsApp and Razorpay payments.</p>
      </Reveal>
      <Play className="relative mx-auto mt-10 max-w-[1000px]">
        {/* Wide screens: every tool wired into CallPlus, with data running along each wire. */}
        <div className="relative hidden aspect-[1000/340] md:block">
          <svg aria-hidden viewBox="0 0 1000 340" className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id="lp2-wire-base" x1="0" x2="1">
                <stop offset="0" stopColor="#d4d4d8" />
                <stop offset="0.5" stopColor="#bcd7ff" />
                <stop offset="1" stopColor="#d4d4d8" />
              </linearGradient>
            </defs>
            {NODES.map((n, i) => (
              <g key={i}>
                <path d={wire(n)} fill="none" stroke="url(#lp2-wire-base)" strokeWidth="1.25" />
                <path d={wire(n)} fill="none" stroke="#2b84ff" strokeWidth="2.5" strokeLinecap="round" className="lp2-wire" style={{ ["--i" as string]: i }} />
              </g>
            ))}
          </svg>
          <ul>
            {items.map((it, i) => (
              <li
                key={it.name}
                className="lp2-node absolute flex w-[22%] -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-left shadow-[0_10px_30px_-18px_rgba(24,24,27,0.35)]"
                style={{ left: `${NODES[i].x / 10}%`, top: `${(NODES[i].y / 340) * 100}%`, ["--i" as string]: i }}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200">{it.el}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium text-zinc-900">{it.name}</span>
                  <span className="block truncate text-[12px] text-zinc-500">{it.what}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="lp2-hub absolute left-1/2 top-1/2 grid h-[120px] w-[150px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[1.25rem] bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff] text-white shadow-[0_24px_50px_-18px_rgba(43,132,255,0.75),inset_0_1px_0_rgba(255,255,255,0.35)]">
            <span className="flex flex-col items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30"><Phone className="h-5 w-5" strokeWidth={2.2} /></span>
              <span className="text-[14px] font-semibold tracking-tight">CallPlus</span>
            </span>
          </div>
        </div>

        {/* Phones: the same tools as a simple grid. */}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:hidden">
          {items.map((it, i) => (
            <li key={it.name} className="lp2-node flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-left" style={{ ["--i" as string]: i }}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200">{it.el}</span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-zinc-900">{it.name}</span>
                <span className="block truncate text-[11.5px] text-zinc-500">{it.what}</span>
              </span>
            </li>
          ))}
        </ul>
      </Play>
    </Wrap>
  )
}

/* ── Features (bento) ───────────────────────────────────────────────────────────────────────────── */

function Card({ title, text, children, className }: { title: string; text: string; children?: React.ReactNode; className?: string }) {
  const tilt = useTilt<HTMLDivElement>(5)
  return (
    <div {...tilt} className={cn(CARD, "lp2-spot lp2-tilt relative flex flex-col overflow-hidden p-6", className)}>
      <span aria-hidden className="lp2-glare" />
      <h3 className="text-[16px] font-medium text-zinc-900">{title}</h3>
      <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-zinc-600">{text}</p>
      <div className="mt-6 flex-1">{children}</div>
    </div>
  )
}

function Bubble({ me, children }: { me?: boolean; children: React.ReactNode }) {
  return (
    <p className={cn("max-w-[85%] rounded-xl px-3 py-2 text-[12.5px] leading-snug", me ? "ml-auto rounded-br-sm bg-[#2b84ff] text-white" : "rounded-bl-sm bg-zinc-100 text-zinc-600")}>{children}</p>
  )
}

/** Highlights one language after another, as if the agent were switching between them. */
function LangChips({ langs }: { langs: string[] }) {
  const [ref, inView] = useInView()
  const reduced = usePrefersReducedMotion()
  const [i, setI] = React.useState(1)
  React.useEffect(() => {
    if (!inView || reduced) return
    const id = window.setInterval(() => setI((n) => (n + 1) % langs.length), 1700)
    return () => window.clearInterval(id)
  }, [inView, reduced, langs.length])
  return (
    <div ref={ref} className="mt-5 flex flex-wrap gap-2">
      {langs.map((l, k) => (
        <span key={l} className={cn("rounded-full px-3 py-1 text-[12px] transition-all duration-500", k === i ? "scale-105 bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600")}>{l}</span>
      ))}
    </div>
  )
}

function Features() {
  const langs = ["हिन्दी", "English", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "मराठी", "বাংলা", "ગુજરાતી"]
  return (
    <Wrap id="features" className="mt-32">
      <Reveal>
        <Heading title="Everything a call center does." sub="From the first ring to the follow-up, without anyone waiting on hold." />
      </Reveal>
      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Reveal><Card title="Speaks your language" text="Hears 22 Indian languages and English. Speaks English and 10 Indian languages aloud. Callers can interrupt, like a real conversation." className="h-full">
          <div className="flex h-12 items-end justify-center gap-[3px]" aria-hidden>
            {Array.from({ length: 36 }).map((_, i) => (
              <i key={i} className="w-[3px] rounded-full bg-zinc-300 [animation:cp-wave_1.6s_ease-in-out_infinite]" style={{ height: `${20 + ((i * 37) % 80)}%`, animationDelay: `${i * 55}ms`, transformOrigin: "bottom" }} />
            ))}
          </div>
          <LangChips langs={langs} />
          <p className="mt-3 text-[12px] leading-5 text-zinc-500">Also hears Assamese, Urdu, Nepali and nine more, answered with the nearest voice.</p>
        </Card></Reveal>

        <Reveal delay={80}><Card title="Calls people back when asked" text="Say “call me in 5 minutes” and the AI calls at that time, knowing why." className="h-full">
          <Seq className="space-y-2">
            <Typing />
            <Bubble>Can you call me back in 5 minutes?</Bubble>
            <Typing me />
            <Bubble me>Sure, I will call you at 4:35 PM.</Bubble>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px] text-zinc-600">
              <PhoneForwarded className="h-3.5 w-3.5 text-sky-600" /> Callback scheduled · 4:35 PM
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px] text-zinc-500">
              <Phone className="h-3.5 w-3.5" /> No answer? Tries again in 10 minutes
            </div>
          </Seq>
        </Card></Reveal>

        <Reveal delay={160}><Card title="Follows up on WhatsApp" text="Confirmations, reminders and links, sent right after the call." className="h-full">
          <Seq className="space-y-2">
            <div className="flex items-center gap-2 text-[12px] text-zinc-600"><WhatsAppMark className="h-4 w-4" /> WhatsApp · Apna Salon</div>
            <Bubble>Hi Asha, your haircut is booked for Friday at 4:00 PM.</Bubble>
            <Typing me />
            <Bubble me>Thank you!</Bubble>
            <Bubble>Reminder: we see you tomorrow at 4:00 PM.</Bubble>
          </Seq>
        </Card></Reveal>

        <Reveal className="md:col-span-2"><Card title="Plan calls by just talking" text="Tell the AI what you need. It asks what is missing, then sets up who to call, when, and what to find out." className="h-full">
          <div className="grid gap-3 sm:grid-cols-2">
            <Seq className="space-y-2">
              <Bubble>Call everyone tomorrow at 11 and ask if they are happy.</Bubble>
              <Typing me />
              <Bubble me>Done. I will ask how their last visit was, and if they want to book again.</Bubble>
            </Seq>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-[12.5px]">
              <p className="flex items-center gap-2 font-medium text-zinc-800"><Sparkles className="h-3.5 w-3.5 text-[#2b84ff]" /> Customer follow-up</p>
              <p className="mt-2 flex items-center gap-2 text-zinc-600"><Users className="h-3.5 w-3.5" /> All customers with a phone</p>
              <p className="mt-1 flex items-center gap-2 text-zinc-600"><CalendarClock className="h-3.5 w-3.5" /> Tomorrow, 11:00 AM</p>
              <p className="mt-3 text-zinc-500">The AI will find out</p>
              <ul className="mt-1 space-y-1 text-zinc-600">
                <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Are you happy with your last visit?</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600" /> Would you like to book again?</li>
              </ul>
            </div>
          </div>
        </Card></Reveal>

        <Reveal delay={80}><Card title="Knows your business" text="Upload your prices, timings and policies. It answers from them, and you can review every call afterwards." className="h-full">
          <Seq as="ul" fast className="space-y-2 text-[12.5px]">
            {[["price-list.pdf", "indexed"], ["timings-and-holidays.txt", "indexed"], ["refund-policy.md", "indexed"]].map(([f, s]) => (
              <li key={f} className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-zinc-600"><BookOpen className="h-3.5 w-3.5 text-zinc-500" /> {f}</span>
                  <span className="relative inline-block">
                    <span className="lp2-indexing text-zinc-400" aria-hidden>indexing</span>
                    <span className="lp2-indexed absolute right-0 top-0 text-emerald-600">{s}</span>
                  </span>
                </div>
                <div aria-hidden className="lp2-bar mt-2" />
              </li>
            ))}
          </Seq>
        </Card></Reveal>

        <Reveal><Card title="Hands off to your team" text="When a person is needed, your phones ring. They get the full transcript first." className="h-full">
          <Seq fast className="space-y-2">
            {[["Aisha", "Calling"], ["Dev", "Free"], ["Meera", "Away"]].map(([n, s], i) => (
              <div key={n} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-zinc-600"><span className="grid h-6 w-6 place-items-center rounded-full bg-zinc-100 text-[10px]">{n[0]}</span>{n}</span>
                <span className={cn("flex items-center gap-2", i === 0 ? "text-emerald-600" : "text-zinc-500")}>{i === 0 ? <span aria-hidden className="lp2-live" /> : null}{s}</span>
              </div>
            ))}
          </Seq>
        </Card></Reveal>

        <Reveal delay={80}><Card title="Inbox for every channel" text="Calls, WhatsApp, chat and email in one place, with the whole history of each customer." className="h-full">
          <Seq fast className="space-y-2 text-[12.5px]">
            {[[<Phone key="p" className="h-3.5 w-3.5" />, "Call · Asha", "2m"], [<MessageCircle key="m" className="h-3.5 w-3.5" />, "WhatsApp · Rohit", "9m"], [<MessageCircle key="c" className="h-3.5 w-3.5" />, "Chat · Website", "21m"]].map(([i, t, m], k) => (
              <div key={k} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-600">
                <span className="flex items-center gap-2 text-zinc-600">{i as React.ReactNode}{t as string}</span>
                <span className="flex items-center gap-2 text-zinc-500">{k === 0 ? <span aria-hidden className="lp2-live" /> : null}{m as string}</span>
              </div>
            ))}
          </Seq>
        </Card></Reveal>

        <Reveal delay={160}><Card title="Private by design" text="Every workspace is isolated. Call recording is off until you turn it on." className="h-full">
          <div className="grid place-items-center py-2">
            <span className="lp2-shield lp2-float grid h-16 w-16 place-items-center rounded-2xl border border-zinc-200 bg-zinc-50"><Lock className="h-7 w-7 text-zinc-600" /></span>
            <p className="mt-3 text-[12px] text-zinc-500">Your data stays yours</p>
          </div>
        </Card></Reveal>
      </div>
    </Wrap>
  )
}

/* ── How it works ───────────────────────────────────────────────────────────────────────────────── */

function How() {
  const steps: { n: string; t: string; d: string; art: React.ReactNode }[] = [
    {
      n: "01",
      t: "Connect your number",
      d: "Bring a Twilio or Exotel number, or your WhatsApp. It takes a few minutes, with no engineer.",
      art: (
        <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px]">
          <Phone className="h-3.5 w-3.5 text-zinc-500" />
          <span className="tabular-nums text-zinc-700">+91 80 4555 0100</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-emerald-600"><span aria-hidden className="lp2-live" /> Connected</span>
        </div>
      ),
    },
    {
      n: "02",
      t: "Teach it your business",
      d: "Add your prices, timings and policies. Pick a ready-made receptionist and a voice.",
      art: (
        <div className="space-y-1.5 text-[12px]">
          {["price-list.pdf", "timings.txt"].map((f, i) => (
            <div key={f} className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5" style={{ ["--i" as string]: i + 2 }}>
              <span className="flex items-center gap-2 text-zinc-600"><BookOpen className="h-3.5 w-3.5 text-zinc-500" />{f}</span>
              <div aria-hidden className="lp2-bar mt-1.5" />
            </div>
          ))}
        </div>
      ),
    },
    {
      n: "03",
      t: "Go live",
      d: "It answers every call. Your team steps in only when it should, with the full context.",
      art: (
        <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px]">
          <span className="flex h-6 items-end gap-[3px]" aria-hidden>
            {[40, 80, 55, 100, 65, 30, 85].map((h, i) => (
              <i key={i} className="lp2-audio-bar w-[3px] rounded-full bg-[#2b84ff]" style={{ height: `${h}%`, animationDelay: `${i * 110}ms` }} />
            ))}
          </span>
          <span className="text-zinc-700">Answering in Hindi</span>
          <span className="ml-auto tabular-nums text-zinc-500">0:42</span>
        </div>
      ),
    },
  ]
  return (
    <Wrap id="how" className="mt-32">
      <Reveal><Heading center title="Live in one sitting." sub="Three steps from sign-up to your first answered call." /></Reveal>
      <Play className="relative mt-14 grid gap-4 md:grid-cols-3">
        <div aria-hidden className="lp2-line pointer-events-none absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-transparent via-[#2b84ff]/60 to-transparent md:block" />
        <span aria-hidden className="lp2-pulse pointer-events-none absolute top-11 z-10 hidden h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2b84ff] shadow-[0_0_0_4px_rgba(43,132,255,0.18),0_0_16px_rgba(43,132,255,0.8)] md:block" />
        {steps.map((st, i) => (
          <div key={st.n} className="lp2-rise" style={{ ["--step" as string]: i }}>
            <StepCard step={i}>
              <span className="lp2-step-badge relative z-10 grid h-10 w-10 place-items-center rounded-full border border-zinc-200 bg-white text-[12px] font-medium tabular-nums text-[#2b84ff]">{st.n}</span>
              <h3 className="mt-5 text-[16px] font-medium text-zinc-900">{st.t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-zinc-600">{st.d}</p>
              <div className="mt-5">{st.art}</div>
            </StepCard>
          </div>
        ))}
      </Play>
    </Wrap>
  )
}

function StepCard({ step, children }: { step: number; children: React.ReactNode }) {
  const tilt = useTilt<HTMLDivElement>(4)
  return (
    <div {...tilt} className={cn(CARD, "lp2-spot lp2-tilt relative h-full overflow-hidden p-6")} style={{ ["--step" as string]: step }}>
      <span aria-hidden className="lp2-glare" />
      {children}
    </div>
  )
}

/* ── Use cases (a scrolling band) ───────────────────────────────────────────────────────────────── */

const CASE_ICONS = [Scissors, Stethoscope, GraduationCap, Building2, Store, Wrench, UtensilsCrossed, IndianRupee]

const CASES = [
  ["Salons and spas", "Books appointments, reschedules, and reminds clients the day before."],
  ["Clinics", "Answers timing questions, books slots and calls patients back."],
  ["Coaching classes", "Replies to enquiries at night and collects the parent's details."],
  ["Real estate", "Qualifies leads by budget and area, then books the site visit."],
  ["Shops and showrooms", "Tells callers price and stock, and sends the address on WhatsApp."],
  ["Home services", "Takes the problem and address, and schedules the visit."],
  ["Restaurants", "Handles table bookings and answers menu and timing questions."],
  ["Collections", "Reminds people about dues politely and notes their promised dates."],
]

function UseCases() {
  const card = ([t, d]: string[]) => {
    const Icon = CASE_ICONS[CASES.findIndex(([name]) => name === t)] ?? Store
    return (
    <div key={t} className={cn(CARD, "w-[300px] shrink-0 p-5 shadow-[0_14px_30px_-22px_rgba(24,24,27,0.35)] transition-transform duration-300 hover:-translate-y-1")}>
      <p className="flex items-center gap-2.5 text-[15px] font-medium text-zinc-900">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2b84ff]/10 text-[#2b84ff]"><Icon className="h-4 w-4" strokeWidth={1.8} /></span>
        {t}
      </p>
      <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-600">{d}</p>
    </div>
    )
  }
  return (
    <section className="mt-32 overflow-hidden">
      <Reveal>
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8"><Heading title="Built for businesses that live on the phone." sub="A few things owners set up on day one." /></div>
      </Reveal>
      <div className="lp2-plane relative mt-12 py-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent),linear-gradient(transparent,#000_12%,#000_88%,transparent)] [mask-composite:intersect]">
        <div>
          <Marquee pauseOnHover className="[--duration:60s] [--gap:1rem]">{CASES.slice(0, 4).map(card)}</Marquee>
          <Marquee reverse pauseOnHover className="[--duration:70s] [--gap:1rem]">{CASES.slice(4).map(card)}</Marquee>
        </div>
      </div>
    </section>
  )
}

/* ── Pricing ────────────────────────────────────────────────────────────────────────────────────── */

const inr = (v: number) => "₹" + v.toLocaleString("en-IN")

const inr0 = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN")
const inr2 = (v: number) => "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const SLIDERS: { key: keyof Usage; label: string; max: number; step: number; hint: string }[] = [
  { key: "inbound", label: "Answered calls", max: 8000, step: 50, hint: "minutes a month" },
  { key: "outbound", label: "Outbound calls", max: 8000, step: 50, hint: "minutes a month" },
  { key: "whatsapp", label: "WhatsApp messages", max: 30000, step: 100, hint: "messages a month" },
  { key: "sms", label: "SMS", max: 10000, step: 100, hint: "messages a month" },
  { key: "email", label: "Emails to customers", max: 10000, step: 100, hint: "emails a month" },
]

/** The cheapest monthly plan whose allowances cover this usage, or null when none does. */
function coveringPlan(u: Usage) {
  const caps = [
    { name: "Starter", price: 2999, minutes: 300, whatsapp: 1000, sms: 300, email: 500 },
    { name: "Growth", price: 12999, minutes: 1500, whatsapp: 5000, sms: 1500, email: 2000 },
    { name: "Scale", price: 54999, minutes: 6000, whatsapp: 25000, sms: 8000, email: 10000 },
  ]
  return caps.find((c) => u.inbound + u.outbound <= c.minutes && u.whatsapp <= c.whatsapp && u.sms <= c.sms && u.email <= c.email) ?? null
}

// Answered, outbound, WhatsApp, SMS, email: two blues for calls, green for WhatsApp, greys for the rest.
const SPLIT_COLORS = ["#2b84ff", "#9cc9ff", "#10b981", "#a1a1aa", "#d4d4d8"]

/** Each line's share of the estimate as a ring. The list beside it carries the same numbers in words. */
function SpendRing({ parts }: { parts: number[] }) {
  const total = parts.reduce((a, b) => a + b, 0)
  const r = 38
  const c = 2 * Math.PI * r
  const lens = parts.map((v) => (total > 0 ? (v / total) * c : 0))
  const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="lp2-donut h-24 w-24 shrink-0 -rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#f4f4f5" strokeWidth="11" />
      {lens.map((len, i) => (
        <circle key={i} data-seg cx="50" cy="50" r={r} fill="none" stroke={SPLIT_COLORS[i % SPLIT_COLORS.length]} strokeWidth="11" strokeDasharray={`${Math.max(0, len - (len > 2 ? 1.2 : 0))} ${c}`} strokeDashoffset={-starts[i]} />
      ))}
    </svg>
  )
}

function UsagePricing({ signedIn }: { signedIn: boolean }) {
  const [u, setU] = React.useState<Usage>({ inbound: 300, outbound: 100, whatsapp: 1000, sms: 200, email: 300 })
  const est = estimate(u)
  const plan = coveringPlan(u)
  const planCheaper = plan !== null && plan.price < est.subtotal
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className={cn(CARD, "p-6 hover:border-zinc-200")}>
        <h3 className="text-[16px] font-medium text-zinc-900">Estimate your month</h3>
        <p className="mt-1 text-[13px] text-zinc-500">Slide to what you expect. You are charged for what you actually use.</p>
        <div className="mt-6 space-y-6">
          {SLIDERS.map((sl) => (
            <div key={sl.key}>
              <div className="flex items-baseline justify-between text-[13.5px]">
                <label htmlFor={`use-${sl.key}`} className="font-medium text-zinc-800">{sl.label}</label>
                <span className="tabular-nums text-zinc-900">{u[sl.key].toLocaleString("en-IN")} <span className="text-[12px] text-zinc-500">{sl.hint}</span></span>
              </div>
              <input
                id={`use-${sl.key}`}
                type="range"
                min={0}
                max={sl.max}
                step={sl.step}
                value={u[sl.key]}
                onChange={(e) => setU((p) => ({ ...p, [sl.key]: Number(e.target.value) }))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-zinc-200 accent-[#2b84ff]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className={cn(CARD, "p-6 hover:border-zinc-200")}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-[16px] font-medium text-zinc-900">Your estimate</h3>
              <p className="mt-1 text-[12.5px] text-zinc-500">Where the money goes</p>
            </div>
            <SpendRing parts={est.lines.map((l) => l.amount)} />
          </div>
          <ul className="mt-4 divide-y divide-zinc-100 text-[13.5px]">
            {est.lines.map((l, i) => (
              <li key={l.key} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex items-start gap-2.5 text-zinc-600">
                  <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: SPLIT_COLORS[i % SPLIT_COLORS.length] }} />
                  <span>
                  {l.label}
                  <span className="block text-[12px] text-zinc-400">{l.qty.toLocaleString("en-IN")} {l.unit} × {inr2(l.rate)}</span>
                  </span>
                </span>
                <span className="tabular-nums text-zinc-900">{inr2(l.amount)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-zinc-200 pt-3 text-[13px]">
            <p className="flex justify-between text-zinc-600"><span>Subtotal</span><span className="tabular-nums">{inr2(est.subtotal)}</span></p>
            <p className="flex justify-between text-zinc-500"><span>GST (18%)</span><span className="tabular-nums">{inr2(est.gst)}</span></p>
            <p className="flex items-baseline justify-between pt-1 text-zinc-900"><span className="font-medium">About a month</span><span className="text-[26px] font-medium tracking-[-0.02em] tabular-nums"><AnimatedNumber value={est.total} format={inr0} /></span></p>
          </div>
          <p className="mt-3 text-[12px] leading-5 text-zinc-500">
            Heavier months earn lower call rates ({inr2(est.tier.inbound)} answered, {inr2(est.tier.outbound)} outbound per minute at this level).
            {planCheaper ? ` Heads up: the ${plan.name} plan (${inr0(plan.price)} a month) would cover all of this for less.` : plan ? "" : " This is above what the monthly plans include, so pay as you use is the simpler fit."}
          </p>
          <Link href={signedIn ? "/billing" : "/signup"} className={cn("mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13.5px] font-medium transition", BLUE)}>
            {signedIn ? "Add credit" : "Start free"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className={cn(CARD, "p-6 hover:border-zinc-200")}>
          <h3 className="text-[16px] font-medium text-zinc-900">Rate card</h3>
          <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[320px] text-left text-[13px]">
            <thead>
              <tr className="text-[12px] text-zinc-500"><th className="pb-2 font-medium">Monthly spend</th><th className="pb-2 font-medium">Answered / min</th><th className="pb-2 font-medium">Outbound / min</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              {MINUTE_TIERS.map((t, i) => (
                <tr key={t.from}>
                  <td className="py-2">{i === MINUTE_TIERS.length - 1 ? `${inr0(t.from)}+` : i === 0 ? `Up to ${inr0(MINUTE_TIERS[1].from - 1)}` : `${inr0(t.from)} to ${inr0(MINUTE_TIERS[i + 1].from - 1)}`}</td>
                  <td className="py-2 tabular-nums">{inr2(t.inbound)}</td>
                  <td className="py-2 tabular-nums">{inr2(t.outbound)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="mt-3 text-[12.5px] leading-5 text-zinc-500">
            WhatsApp {inr2(MESSAGE_RATES.whatsapp)}, SMS {inr2(MESSAGE_RATES.sms)}, customer email {inr2(MESSAGE_RATES.email)} per message. Browser calls and calls on your own Exotel number are {inr2(OWN_LINE_RATE)} a minute. Calls to or from another country are {inr2(ABROAD_RATE)} a minute. Minutes are billed per call, rounded up. Prices exclude GST. Pay as you use has no monthly fee and your wallet balance never expires.
          </p>
        </div>
      </div>
    </div>
  )
}

function PlanCard({ featured, children }: { featured?: boolean; children: React.ReactNode }) {
  const tilt = useTilt<HTMLElement>(4)
  return (
    <article {...tilt} className={cn("lp2-spot lp2-tilt relative flex h-full flex-col overflow-hidden rounded-2xl border p-6", featured ? "border-[#2b84ff]/40 bg-zinc-50 shadow-[0_24px_50px_-30px_rgba(43,132,255,0.6)]" : "border-zinc-200 bg-white")}>
      <span aria-hidden className="lp2-glare" />
      {children}
    </article>
  )
}

function Pricing({ signedIn }: { signedIn: boolean }) {
  const [mode, setMode] = React.useState<"usage" | "plans">("usage")
  const [annual, setAnnual] = React.useState(true)
  return (
    <Wrap id="pricing" className="mt-32">
      <Reveal>
        <Heading center title={mode === "usage" ? "Pay for what you use." : "Simple pricing, in rupees."} sub={mode === "usage" ? "Pay as you use has no monthly fee. Every call, message and email is charged at its own rate, and you only pay for what you use." : "Prefer a fixed bill? Pick a plan that fits. No hidden fees."} />
        <Segmented className="mt-8" label="Pricing model" value={mode} onChange={setMode} options={[{ v: "usage" as const, l: "Pay as you use" }, { v: "plans" as const, l: "Monthly plans" }]} />
        {mode === "plans" ? (
          <Segmented className="mt-3" label="Billing period" value={annual} onChange={setAnnual} options={[{ v: false, l: "Monthly" }, { v: true, l: "Annual · 2 months free" }]} />
        ) : null}
      </Reveal>
      {mode === "usage" ? <UsagePricing signedIn={signedIn} /> : null}
      {mode === "plans" ? (
      <>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TIERS.map((t, i) => {
          const free = t.monthly === 0
          const price = free ? 0 : annual ? Math.round(t.yearly / 12) : t.monthly
          return (
            <Reveal key={t.name} delay={i * 70}>
              <PlanCard featured={t.featured}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-medium text-zinc-900">{t.name}</h3>
                  {t.featured ? <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-white">Popular</span> : null}
                </div>
                <p className="mt-1 text-[13px] text-zinc-500">{t.blurb}</p>
                <p className="mt-6 text-[38px] font-medium leading-none tracking-[-0.03em] text-zinc-900 tabular-nums"><AnimatedNumber value={price} format={(n) => inr(Math.round(n))} /></p>
                <p className="mt-2 min-h-[2.4em] text-[12.5px] text-zinc-500">{free ? "free, no time limit" : annual ? `a month, billed ${inr(t.yearly)} a year` : "a month, billed monthly"}</p>
                <Link href="/signup" className={cn("mt-5 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-[13.5px] font-medium transition", t.featured ? BLUE : GHOST)}>
                  {t.cta}
                </Link>
                <ul className="mt-6 space-y-3 text-[13.5px] text-zinc-600">
                  {t.features.map((f) => (
                    <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2.5} />{f}</li>
                  ))}
                </ul>
              </PlanCard>
            </Reveal>
          )
        })}
      </div>
      <p className="mt-6 text-center text-[12.5px] text-zinc-500">Prices exclude GST. Minutes are billed per call, rounded up. Need more? <Link href="/signup" className="text-zinc-600 underline underline-offset-4">Talk to us</Link>.</p>
      </>
      ) : null}
    </Wrap>
  )
}

/* ── FAQ ────────────────────────────────────────────────────────────────────────────────────────── */

function Faq() {
  return (
    <Wrap id="faq" className="mt-32">
      <Reveal>
        <Heading center title="Frequently asked questions." sub="Everything you need to know before you start." />
        <p className="mt-3 text-center text-[14px] text-zinc-500">
          <Link href="/answers" className="underline">Longer answers, written so a search engine can quote them</Link>
        </p>
      </Reveal>
      <div className="lp2-faq mx-auto mt-12 grid max-w-3xl gap-10">
        {FAQS.map((g) => (
          <Reveal key={g.group}>
            <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.1em] text-zinc-500">{g.group}</p>
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
              {g.items.map(([q, a]) => (
                <details key={q} className="group relative px-5 transition-colors open:bg-zinc-50/70">
                  <span aria-hidden className="absolute bottom-3 left-0 top-3 w-0.5 origin-center scale-y-0 rounded-full bg-[#2b84ff] transition-transform duration-300 group-open:scale-y-100 motion-reduce:transition-none" />
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14.5px] text-zinc-800 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[14.5px] font-medium text-zinc-800">{q}</h3>
                    <Plus className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-300 group-open:rotate-45 group-open:text-[#2b84ff] motion-reduce:transition-none" />
                  </summary>
                  <p className="pb-4 pr-8 text-[14px] leading-relaxed text-zinc-600">{a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Final call to action and footer ────────────────────────────────────────────────────────────── */

function Cta({ signedIn }: { signedIn: boolean }) {
  return (
    <Wrap id="final-cta" className="mt-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white px-6 py-16 text-center sm:py-20">
          <div aria-hidden className="lp2-floor" />
          <div aria-hidden className="lp2-cta-glow pointer-events-none absolute left-1/2 top-0 h-48 w-[60%] bg-[#2b84ff]/20 blur-3xl" />
          <h2 className="relative mx-auto max-w-2xl text-[clamp(28px,4.2vw,44px)] font-medium leading-[1.1] tracking-[-0.03em] !text-zinc-900">Start answering every call today.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-[15.5px] text-zinc-600">10 free AI minutes. No card needed. Set up in an afternoon.</p>
          <Link href={signedIn ? "/dashboard" : "/signup"} className={cn("lp2-sheen relative mt-8 inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 text-[14px] font-medium transition", BLUE)}>
            {signedIn ? "Open console" : "Get started"} <ArrowRight className="lp2-btn-arrow h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </Wrap>
  )
}

function Footer() {
  const cols = [
    { h: "Product", l: [["Features", "#features"], ["How it works", "#how"], ["Pricing", "/pricing"]] },
    { h: "Company", l: [["FAQ", "#faq"], ["Sign in", "/login"], ["Create account", "/signup"]] },
    {
      h: "Resources",
      l: [
        ["Answers", "/answers"],
        ["AI receptionist for India", "/answers/ai-receptionist-for-indian-businesses"],
        ["Hindi AI voice agent", "/answers/hindi-ai-voice-agent"],
        ["Calls from abroad", "/answers/call-from-abroad-in-the-browser"],
        ["Clone a voice", "/answers/clone-a-voice"],
        ["API docs", "/docs"],
        ["Privacy", "/privacy"],
        ["Terms", "/terms"],
        ["About", "/about"],
        ["Contact", "/contact"],
        ["Security", "/security"],
      ],
    },
  ]
  return (
    <footer className="mt-28 border-t border-zinc-200">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="flex items-center gap-2 text-[15px] font-semibold text-zinc-900">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff]"><Phone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} /></span> CallPlus
          </p>
          <p className="mt-3 max-w-xs text-[13.5px] text-zinc-500">The AI receptionist for calls and WhatsApp, made for Indian businesses.</p>
        </div>
        {cols.map((c) => (
          <nav key={c.h} aria-label={c.h}>
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-zinc-500">{c.h}</p>
            <ul className="mt-3 space-y-0.5 text-[13.5px]">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {h.startsWith("#") ? <a href={h} className="inline-block py-1.5 text-zinc-600 transition hover:text-zinc-900">{t}</a> : <Link href={h} className="inline-block py-1.5 text-zinc-600 transition hover:text-zinc-900">{t}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-[1200px] border-t border-zinc-200 px-5 py-6 text-[12.5px] text-zinc-400 sm:px-8">© {new Date().getFullYear()} CallPlus. All rights reserved.</div>
    </footer>
  )
}

export function LandingV2({ signedIn }: { signedIn: boolean }) {
  return (
    // theme-paper keeps this page light when the visitor's system is dark: the app's global h1 rule
    // colours headings with --foreground, which would otherwise turn near-white on this white page.
    <div className="theme-paper min-h-screen bg-white pb-20 text-zinc-900 antialiased [color-scheme:light] md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(TIERS, FAQS)).replace(/</g, "\\u003c") }} />
      <Nav signedIn={signedIn} />
      <main>
        <Hero signedIn={signedIn} />
        <HeroBar />
        <WorksWith />
        <Features />
        <How />
        <UseCases />
        <Pricing signedIn={signedIn} />
        <Faq />
        <Cta signedIn={signedIn} />
      </main>
      <Footer />
      <StickyCta signedIn={signedIn} />
    </div>
  )
}
