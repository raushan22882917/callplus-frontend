"use client"

/* The marketing page, v5: ordinary sections (no pinned scenes) built from Aceternity-style
   components: a spotlight hero over a product console that lies flat as you scroll, moving rows of
   languages and channels, animated tabs over 3D agent cards, a bento grid of what each call
   produces, a sticky scroll for the four setup steps, pricing with a moving border, and a lamp CTA.
   It follows the site theme (data-theme on <html>) and goes still for reduced motion.
   The drawn art (agent scenes, robot face) is v4's, reused from ../v4/art. */

import * as React from "react"
import Link from "next/link"
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react"
import { ArrowRight, CalendarCheck, Check, Code2, Mail, Menu, MessageSquareText, PhoneCall, Ticket, UserPlus, Webhook, X } from "lucide-react"
import {
  AnimatedTabs,
  BackgroundBeams,
  BentoGrid,
  BentoGridItem,
  CardContainer,
  CardItem,
  ContainerScroll,
  GridBackground,
  InfiniteMovingCards,
  LampContainer,
  MovingBorder,
  Spotlight,
  StickyScroll,
  TextGenerateEffect,
} from "@/components/aceternity"
import { TIERS } from "@/lib/plans"
import { cn } from "@/lib/utils"
import { RazorpayMark, WhatsAppMark } from "../brand-marks"
import { BizScene, RobotFace } from "../v4/art"
import { AGENTS, CATEGORIES, CHANNELS, LANGUAGES, LIVE_EVENTS, MENU, STEPS } from "./content"
import { AgentMock, ConsoleMock, LiveDot, LiveMock, NumbersMock, Pill, SummaryCard, TestCallMock } from "./mocks"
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

/** Fades a block up once, when it first scrolls into view. */
function FadeIn({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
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

/** Call results popping up under the buttons, one at a time, as if calls were landing now. */
function LiveTicker() {
  const reduced = useReducedMotion()
  const [i, setI] = React.useState(0)
  React.useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setI((v) => (v + 1) % LIVE_EVENTS.length), 2800)
    return () => clearInterval(t)
  }, [reduced])
  const e = LIVE_EVENTS[i]
  const Icon = e.icon
  return (
    <div className="relative mx-auto mt-8 h-[58px] w-full max-w-[320px]" aria-hidden>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={i}
          className="lp5-toast absolute inset-x-0"
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.97 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="lp5-toast-icon">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 text-left">
            <b className="block truncate text-[13.5px]">{e.what}</b>
            <small className="flex items-center gap-1.5 text-[11.5px] text-[var(--acet-muted)]">
              <LiveDot /> {e.who} · just now
            </small>
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative overflow-hidden pt-32 sm:pt-40">
      <GridBackground />
      <Spotlight className="-top-40 left-0 md:-top-20 md:left-60" fill="var(--lp5-spot)" />
      <Container className="relative z-10 text-center">
        <motion.p className="lp5-kicker" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <LiveDot /> AI receptionist for Indian businesses
        </motion.p>
        <h1 className="lp5-h1 mt-6">
          <TextGenerateEffect words="Answer every call" delay={0.1} />{" "}
          <br />
          <TextGenerateEffect
            delay={0.35}
            words={[{ text: "with" }, { text: "AI,", className: "font-extrabold tracking-[-0.05em]" }, { text: "in" }, { text: "your language.", className: "lp5-gradient-text" }]}
          />
        </h1>
        <FadeIn delay={0.7}>
          <p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed text-[var(--acet-muted)] sm:text-[17px]">
            It picks up in Hindi, English and 9 more languages, books the visit, and sends the WhatsApp. Day and night.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href={signedIn ? "/dashboard" : "/signup"} className="lp5-btn">
              {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#how" className="lp5-btn lp5-btn-ghost">
              See how it works
            </a>
          </div>
          <p className="mt-4 text-[12.5px] text-[var(--acet-muted)]">10 free AI minutes · No card needed</p>
        </FadeIn>
        <LiveTicker />
      </Container>
      <Container className="relative z-10 mt-10 pb-8 sm:mt-14">
        <ContainerScroll>
          <ConsoleMock />
        </ContainerScroll>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 2. languages */

function Languages() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32" aria-labelledby="lp5-lang-h">
      <BackgroundBeams />
      <Container className="relative z-10 text-center">
        <FadeIn>
          <p className="lp5-big-number" aria-hidden>
            11
          </p>
          <h2 id="lp5-lang-h" className="lp5-h2 mt-2">
            <span className="sr-only">11 </span>Indian languages,
            <br />
            <span className="text-[var(--acet-muted)]">heard and spoken by every agent.</span>
          </h2>
        </FadeIn>
      </Container>
      <div className="relative z-10 mt-12 space-y-3">
        <InfiniteMovingCards
          label="Languages"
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
          speed="normal"
          render={(c) => <span className="lp5-channel-card">{c}</span>}
        />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 3. agents */

function Agents() {
  const [cat, setCat] = React.useState("Popular")
  const reduced = useReducedMotion()
  const cards = AGENTS.filter((a) => a.cats.includes(cat))
  return (
    <section id="agents" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-agents-h">
      <Container>
        <FadeIn className="text-center">
          <Eyebrow>Agents</Eyebrow>
          <h2 id="lp5-agents-h" className="lp5-h2 mt-3">
            An AI agent for every front desk. <AgentChip />
          </h2>
          <AnimatedTabs className="mt-8" tabs={CATEGORIES} value={cat} onChange={setCat} label="Business type" idPrefix="lp5-agents" />
        </FadeIn>
        <div id="lp5-agents-panel" role="tabpanel" aria-labelledby={`lp5-agents-tab-${CATEGORIES.indexOf(cat)}`} className="mt-10">
          <motion.ul layout={!reduced} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {cards.map((a) => (
                <motion.li
                  key={a.role}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.3 }}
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

/* ------------------------------------------------------------------ 4. work done (bento) */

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

function TileArt({ children }: { children: React.ReactNode }) {
  return <div className="lp5-tile-art">{children}</div>
}

function WorkDone() {
  return (
    <section id="outcomes" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-work-h">
      <Container>
        <FadeIn className="mb-12 text-center">
          <Eyebrow>After every call</Eyebrow>
          <h2 id="lp5-work-h" className="lp5-h2 mt-3">
            Every call becomes work done. <AgentChip />
          </h2>
        </FadeIn>
        <FadeIn>
          <BentoGrid className="md:auto-rows-[17rem]">
            <BentoGridItem
              className="md:col-span-2"
              title="Summary to your team"
              description="Who called, what they wanted, how they felt and what happens next."
              header={
                <TileArt>
                  <SummaryCard className="mx-auto max-w-md" />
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
              title="Callback scheduled"
              description="When the caller asks, the agent calls back."
              header={
                <TileArt>
                  <MiniRow icon={<PhoneCall className="h-3.5 w-3.5" />} title="Arjun · Hinglish" sub="Tomorrow, 11 am" end={<Pill>Queued</Pill>} />
                </TileArt>
              }
            />
            <BentoGridItem
              className="md:col-span-2"
              title="Works with what you already use"
              description="WhatsApp, email, SMS, Razorpay pay links, webhooks and a REST API."
              header={
                <TileArt>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <span className="lp5-logo-chip">
                      <WhatsAppMark className="h-5 w-5" /> WhatsApp
                    </span>
                    <span className="lp5-logo-chip">
                      <RazorpayMark className="h-5 w-5" /> Razorpay
                    </span>
                    <span className="lp5-logo-chip">
                      <Mail className="h-5 w-5 text-[var(--acet-brand)]" /> Email
                    </span>
                    <span className="lp5-logo-chip">
                      <MessageSquareText className="h-5 w-5 text-[var(--acet-brand)]" /> SMS
                    </span>
                    <span className="lp5-logo-chip">
                      <Webhook className="h-5 w-5 text-[var(--acet-brand)]" /> Webhooks
                    </span>
                    <span className="lp5-logo-chip">
                      <Code2 className="h-5 w-5 text-[var(--acet-brand)]" /> REST API
                    </span>
                  </div>
                </TileArt>
              }
            />
          </BentoGrid>
        </FadeIn>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 5. how it works */

const STEP_SCREENS = [<NumbersMock key="n" />, <AgentMock key="a" />, <TestCallMock key="t" />, <LiveMock key="l" />]

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-how-h">
      <Container>
        <FadeIn className="mb-10 text-center md:mb-0">
          <Eyebrow>How it works</Eyebrow>
          <h2 id="lp5-how-h" className="lp5-h2 mt-3">
            Live in four steps.
          </h2>
        </FadeIn>
        <StickyScroll content={STEPS.map((s, i) => ({ title: s.title, description: s.note, content: STEP_SCREENS[i] }))} />
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 6. pricing */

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
  return (
    <section id="pricing" className="scroll-mt-20 py-24 sm:py-28" aria-labelledby="lp5-pricing-h">
      <Container>
        <FadeIn className="text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h2 id="lp5-pricing-h" className="lp5-h2 mt-3">
            Simple plans. <span className="lp5-gradient-text">In rupees.</span>
          </h2>
          <div role="group" aria-label="Billing period" className="lp5-toggle mt-8">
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
                <span className={cn("relative transition-colors", annual === o.v ? "text-[var(--acet-paper)]" : "text-[var(--acet-muted)]")}>{o.label}</span>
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
          <div className="lp5-plan mt-5 flex flex-wrap items-center justify-between gap-4 px-6 py-5">
            <div>
              <p className="text-[18px] font-semibold">Enterprise</p>
              <p className="mt-0.5 text-[13.5px] text-[var(--acet-muted)]">Custom limits for larger teams.</p>
            </div>
            <Link href="/contact" className="lp5-btn lp5-btn-ghost lp5-btn-sm">
              Talk to us
            </Link>
          </div>
          <p className="mt-5 text-center text-[12.5px] text-[var(--acet-muted)]">
            Prices exclude GST. Minutes are billed per call, rounded up.{" "}
            <Link href="/pricing" className="underline underline-offset-4 hover:text-[var(--acet-ink)]">
              See per-minute rates
            </Link>
          </p>
        </FadeIn>
      </Container>
    </section>
  )
}

/* ------------------------------------------------------------------ 7. CTA + footer */

function Finale({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="start" className="lp5-dark-slab" aria-labelledby="lp5-cta-h">
      <LampContainer className="min-h-[38rem] pt-40">
        <motion.h2
          id="lp5-cta-h"
          initial={{ opacity: 0.5, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25, duration: 0.8, ease: "easeInOut" }}
          className="lp5-h1 text-center text-white"
        >
          Built so you never{" "}
          <br />
          miss a <span className="lp5-gradient-text">call.</span>
        </motion.h2>
        <p className="mt-5 text-center text-[15px] text-[#a6adbb]">Start free with 10 AI minutes. No card needed.</p>
        <Link href={signedIn ? "/dashboard" : "/signup"} className="lp5-btn lp5-btn-light mt-7">
          {signedIn ? "Open console" : "Start free"} <ArrowRight className="h-4 w-4" />
        </Link>
      </LampContainer>
      <footer className="border-t border-white/10">
        <Container className="flex flex-col gap-4 py-8 text-[13px] text-[#8b93a3] sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {[...MENU, { href: "/security", label: "Security" }, { href: "/terms", label: "Terms" }, { href: "/privacy", label: "Privacy" }].map((m) => (
              <Link key={m.href} href={m.href} className="hover:text-white">
                {m.label}
              </Link>
            ))}
          </nav>
          <span>© {new Date().getFullYear()} CallPlus</span>
        </Container>
      </footer>
    </section>
  )
}

/* ------------------------------------------------------------------ page */

export function LandingV5({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="lp5">
      <a href="#main" className="lp5-skip">
        Skip to content
      </a>
      <Navbar signedIn={signedIn} />
      <main id="main">
        <Hero signedIn={signedIn} />
        <Languages />
        <Agents />
        <WorkDone />
        <HowItWorks />
        <Pricing signedIn={signedIn} />
      </main>
      <Finale signedIn={signedIn} />
    </div>
  )
}
