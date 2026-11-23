"use client"

/* The marketing page, v4: one long scroll story. Each scene is a tall section with a sticky stage
   inside it, and the scroll position through that section drives the scene (motion's useScroll).
   People who ask for reduced motion get every scene in its finished state, with no pinning. */

import * as React from "react"
import Link from "next/link"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  CalendarCheck,
  CircleHelp,
  Mail,
  Menu,
  MessageCircle,
  Mic,
  Phone,
  PhoneCall,
  Play,
  Scissors,
  ShoppingBag,
  Stethoscope,
  Home as HomeIcon,
  FlaskConical,
  IndianRupee,
  Ticket,
  UserPlus,
  UtensilsCrossed,
  Volume2,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react"
import { BizScene, IsoCity, RobotFace } from "./art"
import "./landing-v4.css"


/* ------------------------------------------------------------------ scroll helpers */

const ReducedContext = React.createContext(false)

/** 0 to 1 as the visitor scrolls through `ref` (start of section at top of screen, to its end at
 *  the bottom). With reduced motion it stays at `still`: the state the scene is shown in. */
function useSceneProgress(ref: React.RefObject<HTMLElement | null>, still: number): MotionValue<number> {
  const reduced = React.useContext(ReducedContext)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const fixed = useMotionValue(still)
  return reduced ? fixed : scrollYProgress
}

/** A tall section whose stage sticks to the screen while it plays. */
function Scene({
  id,
  height,
  className = "",
  stageClassName = "",
  still = 1,
  children,
}: {
  id?: string
  height: string
  className?: string
  stageClassName?: string
  /** Progress shown when motion is reduced: 1 is the finished scene, 0 its opening. */
  still?: number
  children: (progress: MotionValue<number>) => React.ReactNode
}) {
  const ref = React.useRef<HTMLElement>(null)
  const progress = useSceneProgress(ref, still)
  return (
    <section id={id} ref={ref} className={`lp4-scene ${className}`} style={{ "--scene-h": height } as React.CSSProperties}>
      <div className={`lp4-stage ${stageClassName}`}>{children(progress)}</div>
    </section>
  )
}

/* ------------------------------------------------------------------ small pieces */

/** The AI receptionist's face beside a headline, with a "speaking" badge. */
function AgentChip({ size = 44 }: { size?: number }) {
  return (
    <span className="lp4-chip" style={{ width: size, height: size }} aria-hidden>
      <RobotFace size={size} />
      <span className="lp4-chip-badge">
        <Volume2 className="h-2.5 w-2.5" />
      </span>
    </span>
  )
}

function Waves({ className = "" }: { className?: string }) {
  return (
    <span className={`lp4-waves ${className}`} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ the floating dock */

const MENU = [
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "API docs" },
  { href: "/answers", label: "Answers" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

function Dock({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  const start = signedIn ? { href: "/dashboard", label: "Open console" } : { href: "/signup", label: "Start free" }
  return (
    <div className="lp4-dock-wrap">
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="lp4-menu"
            aria-label="Site"
          >
            {MENU.map((m) => (
              <Link key={m.href} href={m.href} onClick={() => setOpen(false)}>
                {m.label}
              </Link>
            ))}
            <Link href={signedIn ? "/dashboard" : "/login"} onClick={() => setOpen(false)}>
              {signedIn ? "Console" : "Log in"}
            </Link>
          </motion.nav>
        )}
      </AnimatePresence>
      <div className="lp4-dock">
        <Link href={start.href} className="lp4-dock-start">
          <Play className="h-3.5 w-3.5 fill-current" />
          {start.label}
        </Link>
        <button type="button" className="lp4-dock-btn" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((v) => !v)}>
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
        <Link href="/contact" className="lp4-dock-btn" aria-label="Questions? Contact us">
          <CircleHelp className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}

function ScrollBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  return <motion.div className="lp4-progress" style={{ scaleX }} aria-hidden />
}

function TopBar({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="lp4-top">
      <Link href="/" className="lp4-logo" aria-label="CallPlus home">
        <span className="lp4-logo-mark">
          <PhoneCall className="h-3.5 w-3.5" />
        </span>
        CallPlus
      </Link>
      <Link href={signedIn ? "/dashboard" : "/login"} className="lp4-top-link">
        {signedIn ? "Console" : "Log in"}
      </Link>
    </header>
  )
}

/* ------------------------------------------------------------------ 1. hero */

function Hero() {
  return (
    <Scene height="170vh" className="bg-[var(--paper)]" still={0}>
      {(p) => <HeroStage p={p} />}
    </Scene>
  )
}

/** Words that rise into place one after another when the page opens. */
function Reveal({ words, delay = 0, className }: { words: string; delay?: number; className?: string }) {
  const reduced = React.useContext(ReducedContext)
  return (
    <>
      {words.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          <motion.span
            className={`inline-block ${className ?? ""}`}
            initial={reduced ? false : { opacity: 0, y: 28, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.7, delay: delay + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}
          </motion.span>{" "}
        </React.Fragment>
      ))}
    </>
  )
}

const LIVE_EVENTS = [
  { who: "Neha · Hindi", what: "Booked spa, tomorrow 2 pm", icon: CalendarCheck, side: "left" },
  { who: "Ravi · Tamil", what: "Table for 4 at 8 pm", icon: UtensilsCrossed, side: "right" },
  { who: "Priya · English", what: "WhatsApp confirmation sent", icon: MessageCircle, side: "left" },
  { who: "Arjun · Hinglish", what: "Callback set for 11 am", icon: PhoneCall, side: "right" },
  { who: "Meera · Marathi", what: "Demo class booked", icon: BookOpen, side: "left" },
  { who: "Kabir · Bengali", what: "Lab pickup at 7 am", icon: FlaskConical, side: "right" },
] as const

/** Call results popping up beside the headline, one at a time, as if calls were landing now. */
function LiveToasts() {
  const reduced = React.useContext(ReducedContext)
  const [i, setI] = React.useState(0)
  React.useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setI((v) => (v + 1) % LIVE_EVENTS.length), 2600)
    return () => clearInterval(t)
  }, [reduced])
  const e = LIVE_EVENTS[i]
  const Icon = e.icon
  return (
    <div className="lp4-toasts" aria-hidden>
      <AnimatePresence mode="popLayout">
        <motion.div
          key={i}
          className={`lp4-toast lp4-toast-${e.side}`}
          initial={{ opacity: 0, y: 20, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="lp4-toast-icon">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <b>{e.what}</b>
            <small>
              <span className="lp4-live" /> {e.who} · just now
            </small>
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function HeroStage({ p }: { p: MotionValue<number> }) {
  const reduced = React.useContext(ReducedContext)
  const bgScale = useTransform(p, [0, 1], [1.12, 1])
  const titleY = useTransform(p, [0, 0.6], [0, -60])
  const titleOpacity = useTransform(p, [0.25, 0.65], [1, 0])
  const cueOpacity = useTransform(p, [0, 0.15], [1, 0])
  // The city leans toward the pointer, softly.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotY = useSpring(useTransform(mx, [-1, 1], [-7, 7]), { stiffness: 60, damping: 18 })
  const rotX = useSpring(useTransform(my, [-1, 1], [6, -6]), { stiffness: 60, damping: 18 })
  const onMove = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== "mouse") return
    mx.set((e.clientX / window.innerWidth) * 2 - 1)
    my.set((e.clientY / window.innerHeight) * 2 - 1)
  }
  return (
    <div className="lp4-hero" onPointerMove={onMove}>
      <motion.div className="lp4-hero-bg" style={{ scale: bgScale, rotateX: rotX, rotateY: rotY }} aria-hidden>
        <IsoCity muted className="h-full w-full" />
      </motion.div>
      <div className="lp4-hero-fade" aria-hidden />
      <motion.div style={{ y: titleY, opacity: titleOpacity }} className="relative z-10 px-4 text-center">
        <motion.p
          className="lp4-kicker"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="lp4-live" /> AI receptionist for Indian businesses
        </motion.p>
        <h1 className="lp4-h1">
          <Reveal words="Answer every call" delay={0.1} />
          <br />
          <Reveal words="with" delay={0.4} />
          <Reveal words="AI," delay={0.48} className="lp4-brand-word" />
          <Reveal words="in" delay={0.56} />
          <Reveal words="your language." delay={0.64} className="lp4-accent" />
          <motion.span
            className="inline-block"
            initial={reduced ? false : { opacity: 0, scale: 0.4, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.95 }}
          >
            <AgentChip size={52} />
          </motion.span>
        </h1>
        <motion.p
          className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[var(--muted)]"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.1 }}
        >
          It picks up in Hindi, English and 9 more languages, books the visit, and sends the WhatsApp. Day and night.
        </motion.p>
        <LiveToasts />
      </motion.div>
      <motion.div style={{ opacity: cueOpacity }} className="lp4-cue" aria-hidden>
        <span className="lp4-mouse">
          <i />
        </span>
        Scroll down
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ 2. languages ring */

const LANGUAGES = ["हिन्दी", "English", "বাংলা", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "मराठी", "ગુજરાતી", "ਪੰਜਾਬੀ", "ଓଡ଼ିଆ"]
const CHANNELS = [
  "Phone calls",
  "WhatsApp",
  "Website calls",
  "Email",
  "Exotel numbers",
  "Appointments",
  "Tickets",
  "CRM leads",
  "Campaigns",
  "Razorpay",
  "Webhooks",
  "REST API",
]

function Ring({ items, rotate, tilt, className = "" }: { items: string[]; rotate: MotionValue<number>; tilt: number; className?: string }) {
  const list = [...items, ...items]
  const step = 360 / list.length
  return (
    <div className={`lp4-ring-view ${className}`} style={{ transform: `rotateX(${tilt}deg)` }}>
      <motion.div className="lp4-ring" style={{ rotateY: rotate }}>
        {list.map((label, i) => (
          <span key={i} className="lp4-ring-item" style={{ transform: `rotateY(${i * step}deg) translateZ(var(--ring-r))` }}>
            {label}
          </span>
        ))}
      </motion.div>
    </div>
  )
}

function Languages() {
  return (
    <Scene height="230vh" className="lp4-soft lp4-rise">
      {(p) => <LanguagesStage p={p} />}
    </Scene>
  )
}

function LanguagesStage({ p }: { p: MotionValue<number> }) {
  const count = useTransform(p, [0.02, 0.4], [1, 11])
  const shown = useTransform(count, (v) => Math.round(v))
  const ringA = useTransform(p, [0, 1], [10, -150])
  const ringB = useTransform(p, [0, 1], [-20, 120])
  const lift = useTransform(p, [0, 0.3], [40, 0])
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
      <motion.div style={{ y: lift }} className="relative z-10 px-4 text-center">
        <p className="lp4-big-number">
          <motion.span>{shown}</motion.span>
        </p>
        <p className="mt-2 text-xl font-medium text-[var(--ink)] sm:text-2xl">Indian languages,</p>
        <p className="text-xl font-medium text-[var(--muted)] sm:text-2xl">heard and spoken by every agent.</p>
      </motion.div>
      <div className="lp4-rings" aria-label="Languages and channels">
        <Ring items={LANGUAGES} rotate={ringA} tilt={-6} className="lp4-ring-lang" />
        <Ring items={CHANNELS} rotate={ringB} tilt={-10} className="lp4-ring-chan" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ 3. agents for every business */

type Agent = { role: string; does: string; tags: string[]; badge?: string; icon: LucideIcon; line: string; tint: string; cats: string[] }

const AGENTS: Agent[] = [
  { role: "Clinic receptionist", does: "Books visits, answers fees and timings", tags: ["Hindi", "Bookings", "Reminders"], badge: "Popular", icon: Stethoscope, line: "Dr. Mehta, 5 pm?", tint: "#2b84ff", cats: ["Popular", "Health"] },
  { role: "Salon front desk", does: "Takes spa, hair and nail bookings", tags: ["Hinglish", "WhatsApp", "Bookings"], badge: "Hot", icon: Scissors, line: "Spa kal 2 baje?", tint: "#ec4899", cats: ["Popular", "Services"] },
  { role: "Property enquiry agent", does: "Qualifies buyers and fixes site visits", tags: ["Leads", "Callbacks"], badge: "Trending", icon: HomeIcon, line: "2 BHK, site visit Sat", tint: "#f59e0b", cats: ["Popular", "Real estate"] },
  { role: "Admissions counsellor", does: "Explains courses and fees, books demos", tags: ["Marathi", "Leads"], icon: BookOpen, line: "Demo class booked", tint: "#8b5cf6", cats: ["Education"] },
  { role: "Restaurant order taker", does: "Takes table bookings and order calls", tags: ["Tamil", "Bookings"], badge: "Hot", icon: UtensilsCrossed, line: "Table for 4, 8 pm", tint: "#ef4444", cats: ["Popular", "Food"] },
  { role: "Shop helpline", does: "Order status, returns and store hours", tags: ["Tickets", "WhatsApp"], icon: ShoppingBag, line: "Order ships today", tint: "#10b981", cats: ["Retail"] },
  { role: "Diagnostics lab desk", does: "Test prices, home sample pickups", tags: ["Bengali", "Bookings"], icon: FlaskConical, line: "Pickup at 7 am", tint: "#06b6d4", cats: ["Health"] },
  { role: "Payment reminder caller", does: "Polite dues reminders with a pay link", tags: ["Campaigns", "Razorpay"], badge: "New", icon: IndianRupee, line: "Pay link sent", tint: "#22c55e", cats: ["Popular", "Finance"] },
  { role: "Service booking agent", does: "AC, appliance and repair visits", tags: ["Telugu", "Bookings"], icon: Wrench, line: "Technician at 11", tint: "#f97316", cats: ["Services"] },
  { role: "Hotel reservations", does: "Room availability and check-in help", tags: ["English", "Bookings"], icon: BedDouble, line: "Deluxe room, 2 nights", tint: "#0ea5e9", cats: ["Food", "Services"] },
]
const CATEGORIES = ["Popular", "Health", "Services", "Real estate", "Education", "Food", "Retail", "Finance"]

/** A card that leans toward the pointer with a soft glare, written straight to CSS variables so
 *  moving the mouse never re-renders React. */
function TiltCard({ tint, children }: { tint: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = React.useContext(ReducedContext)
  const move = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || reduced || e.pointerType !== "mouse") return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    el.style.setProperty("--rx", `${(0.5 - y) * 12}deg`)
    el.style.setProperty("--ry", `${(x - 0.5) * 14}deg`)
    el.style.setProperty("--gx", `${x * 100}%`)
    el.style.setProperty("--gy", `${y * 100}%`)
    el.dataset.tilt = "on"
  }
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.style.setProperty("--rx", "0deg")
    el.style.setProperty("--ry", "0deg")
    delete el.dataset.tilt
  }
  return (
    <article ref={ref} className="lp4-card" style={{ "--tint": tint } as React.CSSProperties} onPointerMove={move} onPointerLeave={leave}>
      {children}
      <span className="lp4-card-glare" aria-hidden />
    </article>
  )
}

function Agents() {
  return (
    <Scene id="agents" height="300vh" className="lp4-soft">
      {(p) => <AgentsStage p={p} />}
    </Scene>
  )
}

function AgentsStage({ p }: { p: MotionValue<number> }) {
  const [cat, setCat] = React.useState("Popular")
  const view = React.useRef<HTMLDivElement>(null)
  const rail = React.useRef<HTMLDivElement>(null)
  const [distance, setDistance] = React.useState(0)
  const cards = AGENTS.filter((a) => a.cats.includes(cat))

  React.useEffect(() => {
    const measure = () => setDistance(Math.max(0, (rail.current?.scrollWidth ?? 0) - (view.current?.clientWidth ?? 0)))
    measure()
    const ro = new ResizeObserver(measure)
    if (rail.current) ro.observe(rail.current)
    if (view.current) ro.observe(view.current)
    return () => ro.disconnect()
  }, [cat])

  const reduced = React.useContext(ReducedContext)
  const x = useTransform(p, [0.1, 0.9], [0, -distance])
  return (
    <div className="flex h-full w-full flex-col justify-center gap-6 py-16">
      <div className="px-4 text-center">
        <h2 className="lp4-h2 text-[var(--ink)]">
          An AI agent for every front desk. <AgentChip size={40} />
        </h2>
        <div className="lp4-tabs" role="tablist" aria-label="Business type">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className="lp4-tab">
              {c}
            </button>
          ))}
        </div>
      </div>
      <div ref={view} className="lp4-rail-view">
        <motion.div ref={rail} className="lp4-rail" style={reduced ? undefined : { x }}>
          {cards.map((a) => (
            <TiltCard key={a.role} tint={a.tint}>
              <div className="lp4-card-photo">
                <BizScene icon={a.icon} tint={a.tint} line={a.line} />
                {a.badge && <span className="lp4-card-badge">{a.badge}</span>}
              </div>
              <div className="lp4-card-body">
                <h3 className="text-[17px] font-semibold text-[var(--ink)]">{a.role}</h3>
                <p className="mt-1 text-[13px] leading-snug text-[var(--muted)]">{a.does}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {a.tags.map((t) => (
                    <span key={t} className="lp4-card-tag">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </TiltCard>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ 4. how it works */

const STEPS = [
  { title: "Connect a number.", note: "Use your own Exotel number, or ask us for one and we assign it." },
  { title: "Teach your agent.", note: "Your services, prices and timings, in plain words. Pick a voice and language." },
  { title: "Test it in your browser.", note: "Talk to it before any customer does, with every reply timed." },
  { title: "Go live, day and night.", note: "Every call answered, summarised and followed up." },
]

function HowItWorks() {
  return (
    <>
      <Scene id="how" height="400vh" className="bg-[var(--paper)]">
        {(p) => <StepsStage p={p} />}
      </Scene>
    </>
  )
}

function StepsStage({ p }: { p: MotionValue<number> }) {
  const reduced = React.useContext(ReducedContext)
  const [step, setStep] = React.useState(reduced ? 3 : 0)
  useMotionValueEvent(p, "change", (v) => {
    if (!reduced) setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length * 0.999))))
  })
  const line = useTransform(p, [0, 1], [0, 1])
  return (
    <div className="mx-auto grid h-full w-full max-w-6xl grid-cols-1 content-center items-center gap-6 px-4 pb-24 pt-20 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8 md:py-0">
      <div className="relative flex gap-5 md:gap-7">
        <div className="lp4-line" aria-hidden>
          <motion.i style={{ scaleY: line }} />
          {STEPS.map((_, i) => (
            <b key={i} data-on={i <= step} style={{ top: `${(i / (STEPS.length - 1)) * 100}%` }} />
          ))}
        </div>
        <div className="min-h-[150px] py-2 md:min-h-[260px]">
          <p className="lp4-step-count">
            Step {step + 1} of {STEPS.length}
          </p>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
              <h2 className="lp4-h2 text-[var(--ink)]">
                {STEPS[step].title} {step === 0 && <AgentChip size={40} />}
              </h2>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[var(--muted)]">{STEPS[step].note}</p>
            </motion.div>
          </AnimatePresence>
          <ol className="sr-only">
            {STEPS.map((s) => (
              <li key={s.title}>
                {s.title} {s.note}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="relative h-[300px] sm:h-[400px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            className="absolute inset-0"
            initial={{ opacity: 0, x: 40, rotateY: -8 }}
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={{ opacity: 0, x: -40, rotateY: 8 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 && <NumbersMock />}
            {step === 1 && <AgentMock />}
            {step === 2 && <TestCallMock />}
            {step === 3 && <LiveMock />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

function Window({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="lp4-window">
      <div className="lp4-window-bar">
        <i />
        <i />
        <i />
        <span>{title}</span>
      </div>
      <div className="lp4-window-body">{children}</div>
    </div>
  )
}

function NumbersMock() {
  const rows = [
    { n: "+91 80 4718 2210", who: "Front desk agent", tag: "Your Exotel" },
    { n: "+91 22 6911 0402", who: "Bookings agent", tag: "From CallPlus" },
  ]
  return (
    <Window title="Phone numbers">
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.n} className="lp4-row">
            <span className="lp4-row-icon">
              <Phone className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium tabular-nums">{r.n}</p>
              <p className="text-[12px] text-[var(--muted)]">Answered by {r.who}</p>
            </div>
            <span className="lp4-pill">{r.tag}</span>
          </div>
        ))}
        <div className="lp4-row lp4-row-dashed">
          <span className="lp4-row-icon">
            <UserPlus className="h-3.5 w-3.5" />
          </span>
          <p className="flex-1 text-[var(--ink)]">Request a number</p>
          <ArrowRight className="h-4 w-4 text-[var(--muted)]" />
        </div>
      </div>
    </Window>
  )
}

function AgentMock() {
  return (
    <Window title="Apna Salon Receptionist">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="lp4-field">
          <span>Language</span>
          <b>Hindi + English</b>
        </label>
        <label className="lp4-field">
          <span>Voice</span>
          <b>
            Priya <Waves className="ml-1" />
          </b>
        </label>
        <label className="lp4-field sm:col-span-2">
          <span>Greeting</span>
          <b className="font-normal">Namaste! Thank you for calling Apna Salon. How may I help you today?</b>
        </label>
        <div className="lp4-field sm:col-span-2">
          <span>What it knows</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {["Hair cut ₹300", "Spa ₹1,200", "Open 10 am to 8 pm", "Closed Tuesday"].map((k) => (
              <span key={k} className="lp4-pill">
                {k}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Window>
  )
}

function TestCallMock() {
  const lines = [
    { who: "caller", text: "आप क्या क्या सेवा प्रदान करते हैं?" },
    { who: "agent", text: "हम हेयर कट, कलर, स्पा, फेशियल और नेल सर्विस देते हैं। आप किस सेवा के लिए जानना चाहते हैं?", t: "reply 427 ms" },
    { who: "caller", text: "स्पा, कल दो बजे।" },
    { who: "agent", text: "ठीक है, कल दोपहर दो बजे स्पा। इसी नंबर पर पुष्टि भेज दूँ?", t: "reply 276 ms" },
  ]
  return (
    <Window title="Test call · in your browser">
      <div className="space-y-2.5">
        {lines.map((l, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.25 }}
            className={l.who === "agent" ? "lp4-bubble lp4-bubble-agent" : "lp4-bubble"}
          >
            <p>{l.text}</p>
            {l.t && <span>{l.t}</span>}
          </motion.div>
        ))}
        <div className="flex items-center gap-2 pt-1 text-[12px] text-[var(--muted)]">
          <Mic className="h-3.5 w-3.5" /> Listening <Waves />
        </div>
      </div>
    </Window>
  )
}

function LiveMock() {
  const calls = [
    { who: "Neha S.", what: "Booked spa, Sat 2 pm", lang: "Hindi", live: true },
    { who: "+91 98•• ••3210", what: "Asked about hair colour price", lang: "English" },
    { who: "Arjun K.", what: "Callback tomorrow 11 am", lang: "Hinglish" },
    { who: "+91 70•• ••1180", what: "Cancelled Tuesday visit", lang: "Marathi" },
  ]
  return (
    <Window title="Live calls">
      <div className="space-y-2">
        {calls.map((c) => (
          <div key={c.what} className="lp4-row">
            <span className="lp4-row-icon">{c.live ? <span className="lp4-live" /> : <PhoneCall className="h-3.5 w-3.5" />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{c.who}</p>
              <p className="truncate text-[12px] text-[var(--muted)]">{c.what}</p>
            </div>
            <span className="lp4-pill">{c.live ? "On call" : c.lang}</span>
          </div>
        ))}
      </div>
    </Window>
  )
}

/* ------------------------------------------------------------------ 5. every call becomes work done */

const OUTCOMES = [
  { label: "Appointment booked", icon: CalendarCheck, x: 6, y: 14 },
  { label: "WhatsApp confirmation", icon: MessageCircle, x: 4, y: 50 },
  { label: "Lead in your CRM", icon: UserPlus, x: 8, y: 84 },
  { label: "Ticket opened", icon: Ticket, x: 92, y: 14 },
  { label: "Summary to your team", icon: Mail, x: 96, y: 50 },
  { label: "Callback scheduled", icon: PhoneCall, x: 92, y: 84 },
]

function WorkDone() {
  return (
    <Scene id="outcomes" height="260vh" className="bg-[var(--paper)]">
      {(p) => <WorkDoneStage p={p} />}
    </Scene>
  )
}

function Outcome({ o, i, p }: { o: (typeof OUTCOMES)[number]; i: number; p: MotionValue<number> }) {
  const start = 0.12 + i * 0.08
  const opacity = useTransform(p, [start, start + 0.08], [0, 1])
  const scale = useTransform(p, [start, start + 0.08], [0.85, 1])
  const Icon = o.icon
  return (
    <motion.div className="lp4-outcome" style={{ left: `${o.x}%`, top: `${o.y}%`, opacity, scale }}>
      <Icon className="h-4 w-4" /> {o.label}
    </motion.div>
  )
}

function Wire({ o, i, p }: { o: (typeof OUTCOMES)[number]; i: number; p: MotionValue<number> }) {
  const start = 0.16 + i * 0.08
  const length = useTransform(p, [start, start + 0.1], [0, 1])
  const fromX = o.x < 50 ? o.x + 9 : o.x - 9
  const d = `M${fromX} ${o.y} C ${(fromX + 50) / 2} ${o.y}, ${(fromX + 50) / 2} 50, 50 50`
  const reduced = React.useContext(ReducedContext)
  const packet = useTransform(p, [start + 0.1, start + 0.14], [0, 1])
  return (
    <>
      <motion.path d={d} style={{ pathLength: length }} />
      {!reduced && (
        <motion.circle r="0.9" className="lp4-packet" style={{ opacity: packet }}>
          <animateMotion dur={`${1.6 + i * 0.25}s`} repeatCount="indefinite" path={d} />
        </motion.circle>
      )}
    </>
  )
}

function WorkDoneStage({ p }: { p: MotionValue<number> }) {
  const glow = useTransform(p, [0.6, 0.75], [0, 1])
  const cardY = useTransform(p, [0, 0.2], [40, 0])
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-8 px-4 py-16">
      <h2 className="lp4-h2 text-center text-[var(--ink)]">
        Every call becomes work done. <AgentChip size={40} />
      </h2>
      <div className="lp4-hub">
        <svg className="lp4-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {OUTCOMES.map((o, i) => (
            <Wire key={o.label} o={o} i={i} p={p} />
          ))}
        </svg>
        {OUTCOMES.map((o, i) => (
          <Outcome key={o.label} o={o} i={i} p={p} />
        ))}
        <motion.div className="lp4-summary" style={{ y: cardY }}>
          <motion.span className="lp4-summary-glow" style={{ opacity: glow }} aria-hidden />
          <div className="lp4-summary-inner">
          <div className="flex items-center gap-3">
            <span className="lp4-summary-avatar">NS</span>
            <div className="min-w-0">
              <p className="font-semibold text-[var(--ink)]">Neha Sharma</p>
              <p className="text-[12px] text-[var(--muted)]">Incoming · 2 min 14 s · Hindi</p>
            </div>
            <span className="lp4-sentiment">Happy</span>
          </div>
          <p className="mt-4 text-[14px] leading-relaxed text-[var(--ink)]">
            Wants a spa session tomorrow at 2 pm. Confirmed on this number. Asked about bridal packages for next month.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {["Spa booking", "Follow up: bridal", "Repeat customer"].map((t) => (
              <span key={t} className="lp4-tag-light">
                {t}
              </span>
            ))}
          </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ 6. finale */

function Finale({ signedIn }: { signedIn: boolean }) {
  return (
    <Scene id="start" height="200vh" className="bg-[var(--paper)]">
      {(p) => <FinaleStage p={p} signedIn={signedIn} />}
    </Scene>
  )
}

function FinaleStage({ p, signedIn }: { p: MotionValue<number>; signedIn: boolean }) {
  const filter = useTransform(p, [0.05, 0.7], ["grayscale(1) brightness(1.15)", "grayscale(0) brightness(1)"])
  const veil = useTransform(p, [0.05, 0.7], [0.75, 0.1])
  const cityScale = useTransform(p, [0, 1], [1.15, 1])
  const grow = useTransform(p, [0, 0.75], [0, 1])
  const textY = useTransform(p, [0, 0.5], [0, -30])

  return (
    <>
      <motion.div className="absolute inset-0" style={{ filter, scale: cityScale }} aria-hidden>
        <IsoCity className="h-full w-full" grow={grow} />
      </motion.div>
      <motion.div className="absolute inset-0 bg-[var(--paper)]" style={{ opacity: veil }} aria-hidden />
      <div className="lp4-finale-fade" aria-hidden />
      <motion.div style={{ y: textY }} className="relative z-10 px-4 text-center">
        <h2 className="lp4-h1 text-[var(--ink)]">
          Built so you never
          <br />
          miss a <span className="lp4-accent">call.</span> <AgentChip size={48} />
        </h2>
        <p className="mt-4 text-[15px] text-[var(--muted)]">Start free with 10 AI minutes. No card needed.</p>
        <Link href={signedIn ? "/dashboard" : "/signup"} className="lp4-cta mt-7">
          {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" />
        </Link>
      </motion.div>
      <footer className="lp4-footer">
        <nav className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/pricing">Pricing</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <span>© {new Date().getFullYear()} CallPlus</span>
      </footer>
    </>
  )
}

/* ------------------------------------------------------------------ page */

export function LandingV4({ signedIn }: { signedIn: boolean }) {
  const reduced = Boolean(useReducedMotion())
  return (
    // theme-paper keeps headings dark when the visitor's system is in dark mode (see globals).
    <ReducedContext.Provider value={reduced}>
      <div className="lp4 theme-paper" data-reduced={reduced || undefined}>
        <ScrollBar />
        <TopBar signedIn={signedIn} />
        <main>
          <Hero />
          <Languages />
          <Agents />
          <HowItWorks />
          <WorkDone />
          <Finale signedIn={signedIn} />
        </main>
        <Dock signedIn={signedIn} />
      </div>
    </ReducedContext.Provider>
  )
}
