"use client"

/* The marketing page, v5: light only, built from Aceternity-style components (components/aceternity)
   and 3D renders in /public/landing.
   - Hero: aurora + grid, a keyword H1 that is visible from the first paint, and a 3D parallax stage
     (the AI receptionist render, the robot, and floating call results at different depths).
   - "What is CallPlus?": a quotable answer passage that lights up word by word as you scroll.
   - The console tilts flat on scroll; languages; tabbed 3D agent cards; a bento of what each call
     produces; sticky-scroll setup steps; pricing; a FAQ; a closing CTA.
   Everything goes still for prefers-reduced-motion. Example names and numbers are labelled as such.
   The drawn art (agent scenes, robot face) is v4's, reused from ../v4/art. */

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react"
import { ArrowRight, CalendarCheck, Check, Menu, PhoneCall, Ticket, UserPlus, X } from "lucide-react"
import {
  Accordion,
  AnimatedTabs,
  AuroraBackground,
  BackgroundBeams,
  BentoGrid,
  BentoGridItem,
  CardContainer,
  CardItem,
  ContainerScroll,
  CountUp,
  GridBackground,
  InfiniteMovingCards,
  Layer,
  MovingBorder,
  ParallaxScene,
  StickyScroll,
  TextRevealOnScroll,
} from "@/components/aceternity"
import { TIERS } from "@/lib/plans"
import { MESSAGE_RATES, MINUTE_TIERS } from "@/lib/rates"
import { cn } from "@/lib/utils"
import { WhatsAppMark } from "../brand-marks"
import { BizScene, RobotFace } from "../v4/art"
import { AGENTS, CATEGORIES, CHANNELS, HOME_FAQ, LANGUAGES, LIVE_EVENTS, MENU, STEPS, WHAT_IS } from "./content"
import { AgentMock, ConsoleMock, LiveDot, LiveMock, NumbersMock, Pill, SummaryCard, TestCallMock, Waves } from "./mocks"
// v4's stylesheet carries the keyframes the reused art animates with (all scoped to .lp4-*).
import "../v4/landing-v4.css"
import "./landing-v5.css"

/* ------------------------------------------------------------------ shared bits */

function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="lp5-eyebrow">{children}</p>
}

/** Marks illustrative data, so nobody reads example calls as real customers. */
function ExampleTag({ className }: { className?: string }) {
  return <span className={cn("lp5-example", className)}>Example</span>
}

/** Fades a block up once, when it first scrolls into view. */
function FadeIn({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function AgentChip({ size = 40 }: { size?: number }) {
  return (
    <span className="lp5-chip-face" style={{ width: size, height: size }} aria-hidden>
      <RobotFace size={size} />
    </span>
  )
}

function SectionHead({ eyebrow, title, id, lead, className }: { eyebrow: string; title: React.ReactNode; id: string; lead?: string; className?: string }) {
  return (
    <FadeIn className={cn("mx-auto max-w-3xl text-center", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="lp5-h2 mt-3">
        {title}
      </h2>
      {lead ? <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-[var(--acet-muted)]">{lead}</p> : null}
    </FadeIn>
  )
}

/* ------------------------------------------------------------------ navbar */

function Navbar({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24))
  const start = signedIn ? { href: "/dashboard", label: "Open console" } : { href: "/signup", label: "Start free" }

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div className={cn("lp5-nav mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:px-4", scrolled && "lp5-nav-scrolled")}>
        <Link href="/" className="flex items-center gap-2 rounded-full pr-2 text-[15px] font-semibold tracking-tight" aria-label="CallPlus home">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-[var(--acet-brand)] text-white">
            <PhoneCall className="h-3.5 w-3.5" />
          </span>
          CallPlus
        </Link>
        <nav aria-label="Site" className="ml-4 hidden items-center gap-1 md:flex">
          {MENU.map((m) => (
            <Link key={m.href} href={m.href} className="lp5-nav-link">
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Link href={signedIn ? "/dashboard" : "/login"} className="lp5-nav-link hidden sm:inline-flex">
            {signedIn ? "Console" : "Log in"}
          </Link>
          <Link href={start.href} className="lp5-btn lp5-btn-sm">
            {start.label}
          </Link>
          <button
            type="button"
            className="lp5-icon-btn md:hidden"
            aria-expanded={open}
            aria-controls="lp5-mobile-menu"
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
            id="lp5-mobile-menu"
            aria-label="Site"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="lp5-nav mx-auto mt-2 flex max-w-6xl flex-col p-2 md:hidden"
          >
            {[...MENU, { href: signedIn ? "/dashboard" : "/login", label: signedIn ? "Console" : "Log in" }].map((m) => (
              <Link key={m.href} href={m.href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--acet-hover)]">
                {m.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

/* ------------------------------------------------------------------ 1. hero */

const GREETINGS = [
  { text: "नमस्ते! कैसे मदद करूँ?", lang: "hi", name: "Hindi" },
  { text: "வணக்கம்! எப்படி உதவலாம்?", lang: "ta", name: "Tamil" },
  { text: "Hello! How can I help?", lang: "en", name: "English" },
  { text: "নমস্কার! কীভাবে সাহায্য করব?", lang: "bn", name: "Bengali" },
  { text: "नमस्कार! काय मदत करू?", lang: "mr", name: "Marathi" },
]

/** A value that steps through `length` items every `ms`, unless motion is reduced. */
function useCycle(length: number, ms: number) {
  const reduced = useReducedMotion()
  const [i, setI] = React.useState(0)
  React.useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setI((v) => (v + 1) % length), ms)
    return () => clearInterval(t)
  }, [reduced, length, ms])
  return i
}

/** Shows `children`, animating in afresh whenever `k` changes. Enter only (no exit wait), so a
 *  parent re-render mid-change can never leave it blank. */
function Swap({ k, children, className }: { k: React.Key; children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.span
      key={k}
      className={cn("block", className)}
      initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.span>
  )
}

/** The 3D stage beside the headline: the receptionist render, with call results floating in front. */
function HeroStage() {
  const g = useCycle(GREETINGS.length, 2600)
  const e = useCycle(LIVE_EVENTS.length, 3200)
  const event = LIVE_EVENTS[e]
  const EventIcon = event.icon
  return (
    <ParallaxScene className="relative mx-auto h-[400px] w-full max-w-[560px] sm:h-[500px]" tilt={9}>
      <div aria-hidden className="lp5-hero-glow" />
      <Layer depth={0} className="inset-x-4 bottom-12 top-6 sm:inset-x-6">
        <div className="lp5-hero-frame relative h-[342px] sm:h-[442px]">
          <Image
            src="/landing/human-receptionist.jpg"
            alt="A friendly CallPlus receptionist wearing a headset, answering a customer call"
            fill
            priority
            sizes="(min-width: 1024px) 520px, 92vw"
            className="object-cover object-[50%_35%]"
          />
          <span className="lp5-hero-sheen" aria-hidden />
        </div>
      </Layer>

      <Layer depth={90} float="a" className="left-0 top-0 lg:-left-4">
        <div className="lp5-float-card w-[230px] sm:w-[250px]" aria-hidden>
          <span className="lp5-toast-icon">
            <EventIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <Swap k={e}>
              <b className="block truncate text-[13px]">{event.what}</b>
              <small className="flex items-center gap-1.5 text-[11px] text-[var(--acet-muted)]">
                <LiveDot /> {event.who}
              </small>
            </Swap>
          </span>
          <ExampleTag className="absolute -top-2 right-3" />
        </div>
      </Layer>

      <Layer depth={130} float="b" className="right-0 top-[38%] lg:-right-6">
        <div className="lp5-float-card" aria-hidden>
          <WhatsAppMark className="h-5 w-5" />
          <span className="text-[12.5px] font-semibold">Confirmation sent</span>
        </div>
      </Layer>

      <Layer depth={70} float="c" className="bottom-0 left-2 lg:-left-2">
        <div className="lp5-float-card w-[236px] flex-col !items-start !gap-1" aria-hidden>
          <span className="flex items-center gap-2 text-[11px] font-medium text-[var(--acet-muted)]">
            <Waves /> AI receptionist · {GREETINGS[g].name}
          </span>
          <Swap k={g} className="text-[14px] font-semibold">
            <span lang={GREETINGS[g].lang}>{GREETINGS[g].text}</span>
          </Swap>
        </div>
      </Layer>

      <Layer depth={160} float="a" className="-bottom-4 right-0 w-[118px] sm:w-[150px] lg:-right-2">
        <Image src="/landing/human-specialist-cta.jpg" alt="" width={452} height={720} sizes="150px" className="h-auto w-full rounded-2xl border border-white/70 object-cover drop-shadow-[0_24px_30px_rgba(30,64,175,0.28)]" />
      </Layer>
    </ParallaxScene>
  )
}

function Hero({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion()
  const rise = (delay: number) => (reduced ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const } })
  const fromMonthly = TIERS.find((t) => t.monthly > 0)?.monthly ?? 2999
  return (
    <section className="relative overflow-hidden pb-10 pt-28 sm:pt-36" aria-labelledby="lp5-hero-h">
      <AuroraBackground />
      <GridBackground />
      <Container className="relative z-10 grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8">
        <div className="text-center lg:text-left">
          <motion.p className="lp5-kicker" {...rise(0)}>
            <LiveDot /> Answers calls and WhatsApp, day and night
          </motion.p>
          {/* The H1 is plain text from the first paint: no word starts hidden (search engines, LCP). */}
          <h1 id="lp5-hero-h" className="lp5-h1 lp5-h1-hero mt-6">
            AI receptionist that answers every call, <span className="lp5-shimmer-text">in your language.</span>
          </h1>
          <motion.p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed text-[var(--acet-muted)] sm:text-[17px] lg:mx-0" {...rise(0.15)}>
            It picks up in Hindi, English and 9 more Indian languages, books the visit, and sends the WhatsApp confirmation. It understands 22 Indian languages in all.
          </motion.p>
          <motion.div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start" {...rise(0.25)}>
            <Link href={signedIn ? "/dashboard" : "/signup"} className="lp5-btn lp5-btn-glow">
              {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#how" className="lp5-btn lp5-btn-ghost">
              See how it works
            </a>
          </motion.div>
          <motion.ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-[var(--acet-muted)] lg:justify-start" {...rise(0.35)}>
            {["10 free AI minutes, no card", `From ₹${fromMonthly.toLocaleString("en-IN")} a month`, "Or pay per minute"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[var(--acet-accent)]" strokeWidth={2.6} aria-hidden /> {t}
              </li>
            ))}
          </motion.ul>
        </div>
        <motion.div initial={reduced ? false : { opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>
          <HeroStage />
        </motion.div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 2. what is CallPlus */

function WhatIs() {
  const stats = [
    { n: 22, label: "Indian languages understood" },
    { n: 11, label: "languages spoken aloud, English included" },
    { n: 10, label: "free AI minutes to start, no card" },
  ]
  return (
    <section className="relative py-20 sm:py-28" aria-labelledby="what-is-callplus-h">
      <Container className="max-w-4xl">
        <Eyebrow>What is CallPlus?</Eyebrow>
        <h2 id="what-is-callplus-h" className="sr-only">
          What is CallPlus?
        </h2>
        <TextRevealOnScroll id="what-is-callplus" text={WHAT_IS} className="mt-4 text-[clamp(1.35rem,2.9vw,2.15rem)] font-medium leading-[1.3] tracking-[-0.02em]" />
        <dl className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s, i) => (
            <FadeIn key={s.label} delay={i * 0.08}>
              <div className="lp5-stat">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <CountUp to={s.n} className="lp5-stat-n" />
                  <span className="mt-1 block text-[13.5px] text-[var(--acet-muted)]">{s.label}</span>
                </dd>
              </div>
            </FadeIn>
          ))}
        </dl>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 3. console */

function ConsoleShowcase() {
  return (
    <section className="relative pb-8" aria-labelledby="lp5-console-h">
      <SectionHead eyebrow="Your call floor" id="lp5-console-h" title="Every call, summary and follow-up on one screen." />
      <Container className="mt-10">
        <ContainerScroll>
          <div className="relative">
            <ExampleTag className="absolute right-4 top-4 z-10" />
            <ConsoleMock />
          </div>
        </ContainerScroll>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 4. languages */

function Languages() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-28" aria-labelledby="lp5-lang-h">
      <BackgroundBeams />
      <Container className="relative z-10 grid items-center gap-12 lg:grid-cols-2">
        <FadeIn className="text-center lg:text-left">
          <Eyebrow>Indian languages</Eyebrow>
          <h2 id="lp5-lang-h" className="lp5-h2 mt-3">
            Speaks Hindi, Tamil, Bengali and 8 more. <span className="text-[var(--acet-muted)]">Understands 22 Indian languages.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[16px] leading-relaxed text-[var(--acet-muted)] lg:mx-0">
            Callers switch between Hindi and English mid-sentence; the agent follows. For languages it doesn&apos;t speak aloud, such as Nepali, Urdu and Assamese, it still understands the caller and answers in the nearest voice.
          </p>
        </FadeIn>
        <FadeIn delay={0.1}>
          <CardContainer containerClassName="mx-auto max-w-[520px]">
            <div className="lp5-image-card">
              <CardItem depth={30} className="relative aspect-[1200/670] overflow-hidden rounded-[20px]">
                <Image src="/landing/call-network.webp" alt="A 3D phone handset at the centre of glowing sound waves, linked to call, chat, voice and calendar icons" fill sizes="(min-width: 1024px) 500px, 92vw" className="object-cover" />
              </CardItem>
              <CardItem depth={80} className="absolute -left-3 top-6 sm:-left-6">
                <span className="lp5-float-card !py-2 text-[13px] font-semibold" lang="hi">
                  हिन्दी <small className="font-normal text-[var(--acet-muted)]">Hindi</small>
                </span>
              </CardItem>
              <CardItem depth={100} className="absolute -right-3 bottom-8 sm:-right-6">
                <span className="lp5-float-card !py-2 text-[13px] font-semibold" lang="ta">
                  தமிழ் <small className="font-normal text-[var(--acet-muted)]">Tamil</small>
                </span>
              </CardItem>
            </div>
          </CardContainer>
        </FadeIn>
      </Container>
      <div className="relative z-10 mt-14 space-y-3">
        <InfiniteMovingCards
          label="Languages the agent speaks aloud"
          items={LANGUAGES}
          getKey={(l) => l.name}
          speed="slow"
          render={(l) => (
            <span className="lp5-lang-card">
              <b>{l.native}</b>
              {l.native !== l.name && <small>{l.name}</small>}
            </span>
          )}
        />
        <InfiniteMovingCards
          label="Channels and tools"
          items={CHANNELS}
          getKey={(c) => c}
          direction="right"
          render={(c) => <span className="lp5-channel-card">{c}</span>}
        />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 5. agents */

function Agents() {
  const [cat, setCat] = React.useState("Popular")
  const reduced = useReducedMotion()
  const cards = AGENTS.filter((a) => a.cats.includes(cat))
  return (
    <section id="agents" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-agents-h">
      <Container>
        <SectionHead
          eyebrow="Agents"
          id="lp5-agents-h"
          title={
            <>
              AI voice agents for clinics, salons, real estate, schools and shops <AgentChip />
            </>
          }
        />
        <FadeIn>
          <AnimatedTabs className="mt-8" tabs={CATEGORIES} value={cat} onChange={setCat} label="Business type" idPrefix="lp5-agents" />
        </FadeIn>
        <div id="lp5-agents-panel" role="tabpanel" aria-labelledby={`lp5-agents-tab-${CATEGORIES.indexOf(cat)}`} className="mt-10">
          <motion.ul layout={!reduced} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {cards.map((a) => (
                <motion.li
                  key={a.role}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.35 }}
                >
                  <CardContainer>
                    <article className="lp5-agent-card" style={{ "--tint": a.tint } as React.CSSProperties}>
                      <CardItem depth={50} className="relative aspect-[300/230] overflow-hidden rounded-2xl">
                        <BizScene icon={a.icon} tint={a.tint} line={a.line} />
                        {a.badge && <span className="lp5-badge">{a.badge}</span>}
                      </CardItem>
                      <CardItem depth={30} className="px-1 pb-1 pt-4">
                        <h3 className="text-[17px] font-semibold">{a.role}</h3>
                        <p className="mt-1 text-[13.5px] leading-snug text-[var(--acet-muted)]">{a.does}</p>
                      </CardItem>
                      <CardItem depth={20} className="mt-3 flex flex-wrap gap-1.5 px-1">
                        {a.tags.map((t) => (
                          <Pill key={t}>{t}</Pill>
                        ))}
                      </CardItem>
                    </article>
                  </CardContainer>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </div>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 6. work done (bento) */

function MiniRow({ icon, title, sub, end }: { icon: React.ReactNode; title: string; sub: string; end?: React.ReactNode }) {
  return (
    <div className="lp5-row">
      <span className="lp5-row-icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug">{title}</p>
        <p className="text-[11.5px] text-[var(--acet-muted)]">{sub}</p>
      </div>
      {end}
    </div>
  )
}

function TileArt({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("lp5-tile-art", className)}>{children}</div>
}

function WorkDone() {
  return (
    <section id="outcomes" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-work-h">
      <Container>
        <SectionHead
          eyebrow="After every call"
          id="lp5-work-h"
          className="mb-12"
          title={
            <>
              Bookings, WhatsApp confirmations, callbacks and leads, done for you <AgentChip />
            </>
          }
        />
        <FadeIn>
          <BentoGrid className="md:auto-rows-[17rem]">
            <BentoGridItem
              className="md:col-span-2"
              title="Summary to your team"
              description="Who called, what they wanted, how they felt and what happens next."
              header={
                <TileArt>
                  <SummaryCard className="mx-auto w-full max-w-md" />
                </TileArt>
              }
            />
            <BentoGridItem
              title="Appointment booked"
              description="Straight into the slot the caller picked."
              header={
                <TileArt>
                  <MiniRow icon={<CalendarCheck className="h-3.5 w-3.5" />} title="Spa · Tomorrow 2:00 pm" sub="Neha Sharma · Confirmed" end={<Pill>Booked</Pill>} />
                </TileArt>
              }
            />
            <BentoGridItem
              title="WhatsApp confirmation"
              description="Sent the moment the call ends."
              header={
                <TileArt>
                  <div className="lp5-wa-bubble">
                    Your spa is booked for tomorrow, 2 pm. Reply 1 to change it.
                    <span>11:42 ✓✓</span>
                  </div>
                </TileArt>
              }
            />
            <BentoGridItem
              title="Lead in your CRM"
              description="Qualified, tagged and ready for your team."
              header={
                <TileArt>
                  <MiniRow icon={<UserPlus className="h-3.5 w-3.5" />} title="Arjun K. · 2 BHK" sub="Site visit Saturday" end={<Pill className="lp5-pill-hot">Hot</Pill>} />
                </TileArt>
              }
            />
            <BentoGridItem
              title="Ticket opened"
              description="Complaints and returns never get lost."
              header={
                <TileArt>
                  <MiniRow icon={<Ticket className="h-3.5 w-3.5" />} title="#1042 · Order return" sub="Priority: normal" end={<Pill>Open</Pill>} />
                </TileArt>
              }
            />
            <BentoGridItem
              className="md:col-span-2"
              title="Watch the live floor"
              description="See which calls are on the line right now, and step in when you want to."
              header={
                <div className="relative h-full min-h-[9rem] overflow-hidden rounded-xl">
                  <Image src="/landing/command-center.webp" alt="A 3D AI call command center with a live audio stream and call cards on a glass screen" fill sizes="(min-width: 768px) 700px, 92vw" className="object-cover transition-transform duration-700 group-hover/bento:scale-[1.04] motion-reduce:transition-none" />
                </div>
              }
            />
            <BentoGridItem
              title="Callback scheduled"
              description="When the caller asks, the agent calls back."
              header={
                <TileArt>
                  <MiniRow icon={<PhoneCall className="h-3.5 w-3.5" />} title="Arjun · Hinglish" sub="Tomorrow, 11 am" end={<Pill>Queued</Pill>} />
                </TileArt>
              }
            />
          </BentoGrid>
        </FadeIn>
        <p className="mt-4 text-center text-[12px] text-[var(--acet-muted)]">Names and calls shown are examples.</p>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 7. how it works */

const STEP_SCREENS = [<NumbersMock key="n" />, <AgentMock key="a" />, <TestCallMock key="t" />, <LiveMock key="l" />]

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-how-h">
      <Container>
        <SectionHead eyebrow="How it works" id="lp5-how-h" className="mb-10 md:mb-0" title="Set up your AI receptionist in four steps" />
        <StickyScroll content={STEPS.map((s, i) => ({ title: s.title, description: s.note, content: STEP_SCREENS[i] }))} />
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 8. pricing */

const inr = (v: number) => "₹" + v.toLocaleString("en-IN")

function Price({ value }: { value: number }) {
  const reduced = useReducedMotion()
  return (
    <span className="relative inline-flex overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={reduced ? false : { y: "60%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={reduced ? undefined : { y: "-60%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block tabular-nums"
        >
          {inr(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function Pricing({ signedIn }: { signedIn: boolean }) {
  const [annual, setAnnual] = React.useState(true)
  const reduced = useReducedMotion()
  const low = MINUTE_TIERS[MINUTE_TIERS.length - 1]
  const high = MINUTE_TIERS[0]
  return (
    <section id="pricing" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-pricing-h">
      <Container>
        <SectionHead
          eyebrow="Pricing"
          id="lp5-pricing-h"
          title={
            <>
              AI receptionist pricing, <span className="lp5-gradient-text">in rupees.</span>
            </>
          }
          lead="Pay per minute from a prepaid wallet, or pick a monthly plan. Start free with 10 AI minutes."
        />
        <FadeIn className="mt-8 text-center">
          <div role="group" aria-label="Billing period" className="lp5-toggle">
            {[
              { v: false, label: "Monthly" },
              { v: true, label: "Annual · 2 months free" },
            ].map((o) => (
              <button key={o.label} type="button" aria-pressed={annual === o.v} onClick={() => setAnnual(o.v)} className="relative rounded-full px-4 py-2 text-[13.5px] font-medium">
                {annual === o.v && (
                  <motion.span
                    layoutId="lp5-billing-pill"
                    className="absolute inset-0 rounded-full bg-[var(--acet-ink)]"
                    transition={reduced ? { duration: 0 } : { type: "spring", bounce: 0.2, duration: 0.45 }}
                    aria-hidden
                  />
                )}
                <span className={cn("relative transition-colors", annual === o.v ? "text-white" : "text-[var(--acet-muted)]")}>{o.label}</span>
              </button>
            ))}
          </div>
        </FadeIn>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {TIERS.map((t, i) => {
            const free = t.monthly === 0
            const price = free ? 0 : annual ? Math.round(t.yearly / 12) : t.monthly
            const body = (
              <article className={cn("flex h-full flex-col p-6", t.featured ? "lp5-plan-featured" : "lp5-plan")}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[20px] font-semibold">{t.name}</h3>
                  <span className={cn("lp5-pill", t.featured && "lp5-pill-brand")}>{t.tag}</span>
                </div>
                <p className="mt-1 text-[13px] text-[var(--acet-muted)]">{t.blurb}</p>
                <p className="mt-6 text-[40px] font-semibold leading-none tracking-[-0.04em]">
                  <Price value={price} />
                </p>
                <p className="mt-2 min-h-[2.5em] text-[12.5px] text-[var(--acet-muted)]">
                  {free ? "free, with no time limit" : annual ? `a month, billed ${inr(t.yearly)} a year` : "a month, billed monthly"}
                </p>
                <Link href={signedIn ? "/dashboard" : "/signup"} className={cn("lp5-btn mt-5 w-full justify-center", !t.featured && "lp5-btn-ghost")}>
                  {t.cta}
                </Link>
                <ul className="mt-6 space-y-2.5 text-[13.5px]">
                  {t.features.map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--acet-accent)]" strokeWidth={2.5} aria-hidden />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </article>
            )
            return (
              <FadeIn key={t.name} delay={i * 0.06} className="h-full">
                {t.featured ? <MovingBorder className="h-full">{body}</MovingBorder> : body}
              </FadeIn>
            )
          })}
        </div>

        <FadeIn>
          <div className="lp5-plan mt-5 grid gap-4 px-6 py-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-[17px] font-semibold">Or pay per minute</p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--acet-muted)]">
                Calls to your number cost {inr(low.inbound)} to {inr(high.inbound)} a minute, depending on how much you top up. WhatsApp is ₹{MESSAGE_RATES.whatsapp.toFixed(2)} a message and email ₹{MESSAGE_RATES.email.toFixed(2)}. The wallet balance never expires.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/pricing" className="lp5-btn lp5-btn-ghost lp5-btn-sm">
                See all rates
              </Link>
              <Link href="/contact" className="lp5-btn lp5-btn-ghost lp5-btn-sm">
                Enterprise: talk to us
              </Link>
            </div>
          </div>
          <p className="mt-5 text-center text-[12.5px] text-[var(--acet-muted)]">Prices exclude 18% GST. Minutes are billed per call, rounded up.</p>
        </FadeIn>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 9. FAQ */

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-faq-h">
      <Container className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <FadeIn>
          <Eyebrow>FAQ</Eyebrow>
          <h2 id="lp5-faq-h" className="lp5-h2 mt-3">
            Frequently asked questions
          </h2>
          <p className="mt-4 max-w-sm text-[15.5px] leading-relaxed text-[var(--acet-muted)]">
            Straight answers about languages, prices and what happens when a call needs a person.
          </p>
          <Link href="/answers" className="lp5-btn lp5-btn-ghost lp5-btn-sm mt-6">
            More answers <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </FadeIn>
        <FadeIn delay={0.1}>
          <Accordion items={HOME_FAQ} idPrefix="lp5-faq" />
        </FadeIn>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 10. CTA + footer */

function Finale({ signedIn }: { signedIn: boolean }) {
  const reduced = useReducedMotion()
  return (
    <section id="start" className="relative overflow-hidden pb-10 pt-16 sm:pt-24" aria-labelledby="lp5-cta-h">
      <AuroraBackground />
      <Container className="relative z-10">
        <FadeIn>
          <MovingBorder duration={7} innerClassName="lp5-cta-card">
            <BackgroundBeams className="opacity-70" />
            <div className="relative z-10 grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="text-center md:text-left">
                <h2 id="lp5-cta-h" className="lp5-h1 !text-[clamp(2rem,5vw,3.6rem)]">
                  Built so you never miss a <span className="lp5-shimmer-text">call.</span>
                </h2>
                <p className="mt-4 text-[16px] text-[var(--acet-muted)]">Start free with 10 AI minutes. No card needed.</p>
                <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
                  <Link href={signedIn ? "/dashboard" : "/signup"} className="lp5-btn lp5-btn-glow">
                    {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/contact" className="lp5-btn lp5-btn-ghost">
                    Talk to us
                  </Link>
                </div>
              </div>
              <motion.div
                className="mx-auto w-[150px] sm:w-[190px]"
                initial={reduced ? false : { opacity: 0, y: 40, rotate: -6 }}
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 120, damping: 14 }}
              >
                <div className="acet-float-a">
                  <Image src="/landing/human-specialist-cta.jpg" alt="" width={452} height={720} sizes="190px" className="h-auto w-full rounded-2xl border border-white/70 object-cover drop-shadow-[0_24px_30px_rgba(30,64,175,0.28)]" />
                </div>
              </motion.div>
            </div>
          </MovingBorder>
        </FadeIn>
      </Container>
      <footer className="relative z-10 mt-16">
        <Container className="flex flex-col gap-6 border-t border-[var(--acet-line)] pt-8 text-[13px] text-[var(--acet-muted)] md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-[var(--acet-ink)]">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[var(--acet-brand)] text-white">
                <PhoneCall className="h-3 w-3" />
              </span>
              CallPlus
            </p>
            <p className="mt-2 leading-relaxed">AI receptionist for Indian businesses. CallPlus is a product of Autobot360.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-3">
            {[...MENU, { href: "/security", label: "Security" }, { href: "/terms", label: "Terms" }, { href: "/privacy", label: "Privacy" }].map((m) => (
              <Link key={m.href} href={m.href} className="hover:text-[var(--acet-ink)]">
                {m.label}
              </Link>
            ))}
          </nav>
        </Container>
        <Container className="py-6 text-[12.5px] text-[var(--acet-muted)]">© {new Date().getFullYear()} Autobot360. All rights reserved.</Container>
      </footer>
    </section>
  )
}

/* ------------------------------------------------------------------ page */

export function LandingV5({ signedIn }: { signedIn: boolean }) {
  return (
    // theme-paper: the landing stays light even when the visitor's system is dark.
    <div className="lp5 theme-paper">
      <a href="#main" className="lp5-skip">
        Skip to content
      </a>
      <Navbar signedIn={signedIn} />
      <main id="main">
        <Hero signedIn={signedIn} />
        <WhatIs />
        <ConsoleShowcase />
        <Languages />
        <Agents />
        <WorkDone />
        <HowItWorks />
        <Pricing signedIn={signedIn} />
        <Faq />
      </main>
      <Finale signedIn={signedIn} />
    </div>
  )
}
