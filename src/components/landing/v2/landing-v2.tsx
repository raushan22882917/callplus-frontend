"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  Lock,
  MessageCircle,
  Phone,
  PhoneForwarded,
  Plus,
  Sparkles,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Marquee } from "@/components/ui/marquee"
import { MetaMark, RazorpayMark, TwilioMark, WhatsAppMark } from "../brand-marks"
import { TIERS } from "../pricing"
import { FAQS } from "@/lib/faq-data"
import { homeJsonLd } from "@/lib/seo"
import { estimate, MESSAGE_RATES, MINUTE_TIERS, type Usage } from "@/lib/rates"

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
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-zinc-900">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff]">
            <Phone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
          </span>
          CallPlus<sup className="ml-0.5 text-[9px] font-semibold">®</sup>
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-8 text-[14px] text-zinc-600 md:flex">
          {NAV.map((l) => (
            <a key={l.href} href={l.href} className="inline-flex items-center gap-1 transition-colors hover:text-zinc-900">
              {l.label}
              {l.label === "Product" ? <ChevronDown className="h-3.5 w-3.5 opacity-70" /> : null}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3 text-[14px]">
          {!signedIn && (
            <Link href="/login" className="hidden px-2 text-zinc-600 transition-colors hover:text-zinc-900 sm:block">
              Login
            </Link>
          )}
          <Link href={signedIn ? "/dashboard" : "/signup"} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-medium transition", BLUE)}>
            {signedIn ? "Open console" : "Try for free"} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  )
}

/* ── Hero ────────────────────────────────────────────────────────────────────────────────────────── */

/** The hero's background video: silent, looping, and started from code because React does not always
    write the `muted` attribute, which is what lets browsers allow autoplay. */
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

function Hero() {
  return (
    // The video fills the whole width. Its height is the full 16:9 picture, so nothing is cropped on phones and
    // laptops. On a window that is much wider than it is tall it is trimmed a little from the top and bottom,
    // never by more than about a seventh, because the clip has text near both edges.
    <section className="relative h-[min(56.25vw,max(94vh,48vw))] w-full overflow-hidden bg-[#070b16]">
      <HeroVideo />
      <h1 id="what-is-callplus" className="sr-only">CallPlus, the AI receptionist for calls and WhatsApp</h1>
    </section>
  )
}

/* ── Works with ─────────────────────────────────────────────────────────────────────────────────── */

function WorksWith() {
  const items = [
    { name: "WhatsApp", el: <WhatsAppMark colored={false} className="h-6 w-6" /> },
    { name: "Twilio", el: <TwilioMark colored={false} className="h-6 w-6" /> },
    { name: "Exotel", el: <span className="text-[19px] font-semibold tracking-tight">Exotel</span> },
    { name: "Meta", el: <MetaMark colored={false} className="h-6 w-6" /> },
    { name: "Razorpay", el: <RazorpayMark colored={false} className="h-5 w-5" /> },
    { name: "Sarvam", el: <span className="text-[19px] font-semibold tracking-tight">Sarvam AI</span> },
  ]
  return (
    <Wrap className="mt-16 text-center">
      <p className="text-[15px] text-zinc-600">Works with the tools you already use.</p>
      <p className="mt-1 text-[15px] text-zinc-500">Indian phone numbers, WhatsApp and payments, out of the box.</p>
      <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-2 items-center gap-x-8 gap-y-8 text-zinc-500 sm:grid-cols-3 md:grid-cols-6">
        {items.map((i) => (
          <li key={i.name} className="flex items-center justify-center gap-2 transition-colors hover:text-zinc-900" title={i.name}>
            {i.el}
            <span className="sr-only">{i.name}</span>
          </li>
        ))}
      </ul>
    </Wrap>
  )
}

/* ── Features (bento) ───────────────────────────────────────────────────────────────────────────── */

function Card({ title, text, children, className }: { title: string; text: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn(CARD, "flex flex-col overflow-hidden p-6", className)}>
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

function Features() {
  const langs = ["हिन्दी", "English", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "मराठी", "বাংলা", "ગુજરાતી"]
  return (
    <Wrap id="features" className="mt-32">
      <Reveal>
        <Heading title="Everything a call center does." sub="From the first ring to the follow-up, without anyone waiting on hold." />
      </Reveal>
      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        <Reveal><Card title="Speaks your language" text="Hears 22 Indian languages and English. Speaks 11 of them aloud. Callers can interrupt, like a real conversation." className="h-full">
          <div className="flex h-12 items-end justify-center gap-[3px]" aria-hidden>
            {Array.from({ length: 36 }).map((_, i) => (
              <i key={i} className="w-[3px] rounded-full bg-zinc-300 [animation:cp-wave_1.6s_ease-in-out_infinite]" style={{ height: `${20 + ((i * 37) % 80)}%`, animationDelay: `${i * 55}ms`, transformOrigin: "bottom" }} />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {langs.map((l, i) => (
              <span key={l} className={cn("rounded-full px-3 py-1 text-[12px]", i === 1 ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600")}>{l}</span>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-5 text-zinc-500">Also hears Assamese, Urdu, Nepali and nine more, answered with the nearest voice.</p>
        </Card></Reveal>

        <Reveal delay={80}><Card title="Calls people back when asked" text="Say “call me in 5 minutes” and the AI calls at that time, knowing why." className="h-full">
          <div className="space-y-2">
            <Bubble>Can you call me back in 5 minutes?</Bubble>
            <Bubble me>Sure, I will call you at 4:35 PM.</Bubble>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px] text-zinc-600">
              <PhoneForwarded className="h-3.5 w-3.5 text-sky-600" /> Callback scheduled · 4:35 PM
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12px] text-zinc-500">
              <Phone className="h-3.5 w-3.5" /> No answer? Tries again in 10 minutes
            </div>
          </div>
        </Card></Reveal>

        <Reveal delay={160}><Card title="Follows up on WhatsApp" text="Confirmations, reminders and links, sent right after the call." className="h-full">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[12px] text-zinc-600"><WhatsAppMark className="h-4 w-4" /> WhatsApp · Apna Salon</div>
            <Bubble>Hi Asha, your haircut is booked for Friday at 4:00 PM.</Bubble>
            <Bubble me>Thank you!</Bubble>
            <Bubble>Reminder: we see you tomorrow at 4:00 PM.</Bubble>
          </div>
        </Card></Reveal>

        <Reveal className="md:col-span-2"><Card title="Plan calls by just talking" text="Tell the AI what you need. It asks what is missing, then sets up who to call, when, and what to find out." className="h-full">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Bubble>Call everyone tomorrow at 11 and ask if they are happy.</Bubble>
              <Bubble me>Done. I will ask how their last visit was, and if they want to book again.</Bubble>
            </div>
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

        <Reveal delay={80}><Card title="Knows your business" text="Upload your prices, timings and policies. It answers from them and never makes things up." className="h-full">
          <ul className="space-y-2 text-[12.5px]">
            {[["price-list.pdf", "indexed"], ["timings-and-holidays.txt", "indexed"], ["refund-policy.md", "indexed"]].map(([f, s]) => (
              <li key={f} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
                <span className="flex items-center gap-2 text-zinc-600"><BookOpen className="h-3.5 w-3.5 text-zinc-500" /> {f}</span>
                <span className="text-emerald-600">{s}</span>
              </li>
            ))}
          </ul>
        </Card></Reveal>

        <Reveal><Card title="Hands off to your team" text="When a person is needed, your phones ring. They get the full transcript first." className="h-full">
          <div className="space-y-2">
            {[["Aisha", "Calling"], ["Dev", "Free"], ["Meera", "Away"]].map(([n, s], i) => (
              <div key={n} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12.5px]">
                <span className="flex items-center gap-2 text-zinc-600"><span className="grid h-6 w-6 place-items-center rounded-full bg-zinc-100 text-[10px]">{n[0]}</span>{n}</span>
                <span className={i === 0 ? "text-emerald-600" : "text-zinc-500"}>{s}</span>
              </div>
            ))}
          </div>
        </Card></Reveal>

        <Reveal delay={80}><Card title="Inbox for every channel" text="Calls, WhatsApp, chat and email in one place, with the whole history of each customer." className="h-full">
          <div className="space-y-2 text-[12.5px]">
            {[[<Phone key="p" className="h-3.5 w-3.5" />, "Call · Asha", "2m"], [<MessageCircle key="m" className="h-3.5 w-3.5" />, "WhatsApp · Rohit", "9m"], [<MessageCircle key="c" className="h-3.5 w-3.5" />, "Chat · Website", "21m"]].map(([i, t, m], k) => (
              <div key={k} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-600">
                <span className="flex items-center gap-2 text-zinc-600">{i as React.ReactNode}{t as string}</span>
                <span className="text-zinc-500">{m as string}</span>
              </div>
            ))}
          </div>
        </Card></Reveal>

        <Reveal delay={160}><Card title="Private by design" text="Every workspace is isolated. Call recording is off until you turn it on." className="h-full">
          <div className="grid place-items-center py-2">
            <span className="grid h-16 w-16 place-items-center rounded-2xl border border-zinc-200 bg-zinc-50"><Lock className="h-7 w-7 text-zinc-600" /></span>
            <p className="mt-3 text-[12px] text-zinc-500">Your data stays yours</p>
          </div>
        </Card></Reveal>
      </div>
    </Wrap>
  )
}

/* ── How it works ───────────────────────────────────────────────────────────────────────────────── */

function How() {
  const steps = [
    { n: "01", t: "Connect your number", d: "Bring a Twilio or Exotel number, or your WhatsApp. It takes a few minutes, with no engineer." },
    { n: "02", t: "Teach it your business", d: "Add your prices, timings and policies. Pick a ready-made receptionist and a voice." },
    { n: "03", t: "Go live", d: "It answers every call. Your team steps in only when it should, with the full context." },
  ]
  return (
    <Wrap id="how" className="mt-32">
      <Reveal><Heading center title="Live in one sitting." sub="Three steps from sign-up to your first answered call." /></Reveal>
      <div className="relative mt-14 grid gap-4 md:grid-cols-3">
        <div aria-hidden className="pointer-events-none absolute left-[16%] right-[16%] top-5 hidden h-px bg-gradient-to-r from-transparent via-zinc-300 to-transparent md:block" />
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 90}>
            <div className={cn(CARD, "h-full p-6")}>
              <span className="grid h-10 w-10 place-items-center rounded-full border border-zinc-200 bg-white text-[12px] font-medium text-[#2b84ff]">{s.n}</span>
              <h3 className="mt-5 text-[16px] font-medium text-zinc-900">{s.t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-zinc-600">{s.d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Wrap>
  )
}

/* ── Use cases (a scrolling band) ───────────────────────────────────────────────────────────────── */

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
  const card = ([t, d]: string[]) => (
    <div key={t} className={cn(CARD, "w-[300px] shrink-0 p-5")}>
      <p className="text-[15px] font-medium text-zinc-900">{t}</p>
      <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-600">{d}</p>
    </div>
  )
  return (
    <section className="mt-32 overflow-hidden">
      <Reveal>
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8"><Heading title="Built for businesses that live on the phone." sub="A few things owners set up on day one." /></div>
      </Reveal>
      <div className="relative mt-12 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <Marquee pauseOnHover className="[--duration:60s] [--gap:1rem]">{CASES.slice(0, 4).map(card)}</Marquee>
        <Marquee reverse pauseOnHover className="[--duration:70s] [--gap:1rem]">{CASES.slice(4).map(card)}</Marquee>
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
          <h3 className="text-[16px] font-medium text-zinc-900">Your estimate</h3>
          <ul className="mt-4 divide-y divide-zinc-100 text-[13.5px]">
            {est.lines.map((l) => (
              <li key={l.key} className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-zinc-600">
                  {l.label}
                  <span className="block text-[12px] text-zinc-400">{l.qty.toLocaleString("en-IN")} {l.unit} × {inr2(l.rate)}</span>
                </span>
                <span className="tabular-nums text-zinc-900">{inr2(l.amount)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 border-t border-zinc-200 pt-3 text-[13px]">
            <p className="flex justify-between text-zinc-600"><span>Subtotal</span><span className="tabular-nums">{inr2(est.subtotal)}</span></p>
            <p className="flex justify-between text-zinc-500"><span>GST (18%)</span><span className="tabular-nums">{inr2(est.gst)}</span></p>
            <p className="flex items-baseline justify-between pt-1 text-zinc-900"><span className="font-medium">About a month</span><span className="text-[26px] font-medium tracking-[-0.02em] tabular-nums">{inr0(est.total)}</span></p>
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
          <table className="mt-3 w-full text-left text-[13px]">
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
          <p className="mt-3 text-[12.5px] leading-5 text-zinc-500">
            WhatsApp {inr2(MESSAGE_RATES.whatsapp)}, SMS {inr2(MESSAGE_RATES.sms)}, customer email {inr2(MESSAGE_RATES.email)} per message. Minutes are billed per call, rounded up. Prices exclude GST. No monthly fee and your credit never expires.
          </p>
        </div>
      </div>
    </div>
  )
}

function Pricing({ signedIn }: { signedIn: boolean }) {
  const [mode, setMode] = React.useState<"usage" | "plans">("usage")
  const [annual, setAnnual] = React.useState(true)
  return (
    <Wrap id="pricing" className="mt-32">
      <Reveal>
        <Heading center title={mode === "usage" ? "Pay for what you use." : "Simple pricing, in rupees."} sub={mode === "usage" ? "No monthly fee. Every call, message and email is charged at its own rate, and you only pay for what you use." : "Prefer a fixed bill? Pick a plan that fits. No hidden fees."} />
        <div role="group" aria-label="Pricing model" className="mx-auto mt-8 flex w-fit rounded-lg bg-zinc-100 p-1 text-[13px] ring-1 ring-zinc-200">
          {[{ v: "usage" as const, l: "Pay as you use" }, { v: "plans" as const, l: "Monthly plans" }].map((o) => (
            <button key={o.v} type="button" aria-pressed={mode === o.v} onClick={() => setMode(o.v)} className={cn("rounded-md px-4 py-1.5 font-medium transition", mode === o.v ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-900")}>
              {o.l}
            </button>
          ))}
        </div>
        {mode === "plans" ? (
          <div role="group" aria-label="Billing period" className="mx-auto mt-3 flex w-fit rounded-lg bg-zinc-100 p-1 text-[13px] ring-1 ring-zinc-200">
            {[{ v: false, l: "Monthly" }, { v: true, l: "Annual · 2 months free" }].map((o) => (
              <button key={o.l} type="button" aria-pressed={annual === o.v} onClick={() => setAnnual(o.v)} className={cn("rounded-md px-4 py-1.5 font-medium transition", annual === o.v ? "bg-zinc-900 text-white" : "text-zinc-500 hover:text-zinc-900")}>
                {o.l}
              </button>
            ))}
          </div>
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
              <article className={cn("flex h-full flex-col rounded-2xl border p-6", t.featured ? "border-zinc-200 bg-zinc-50" : "border-zinc-200 bg-white")}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-medium text-zinc-900">{t.name}</h3>
                  {t.featured ? <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-medium text-white">Popular</span> : null}
                </div>
                <p className="mt-1 text-[13px] text-zinc-500">{t.blurb}</p>
                <p className="mt-6 text-[38px] font-medium leading-none tracking-[-0.03em] text-zinc-900 tabular-nums">{inr(price)}</p>
                <p className="mt-2 min-h-[2.4em] text-[12.5px] text-zinc-500">{free ? "free, no time limit" : annual ? `a month, billed ${inr(t.yearly)} a year` : "a month, billed monthly"}</p>
                <Link href="/signup" className={cn("mt-5 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-[13.5px] font-medium transition", t.featured ? BLUE : GHOST)}>
                  {t.cta}
                </Link>
                <ul className="mt-6 space-y-3 text-[13.5px] text-zinc-600">
                  {t.features.map((f) => (
                    <li key={f} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" strokeWidth={2.5} />{f}</li>
                  ))}
                </ul>
              </article>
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
      <div className="mx-auto mt-12 grid max-w-3xl gap-10">
        {FAQS.map((g) => (
          <Reveal key={g.group}>
            <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.1em] text-zinc-500">{g.group}</p>
            <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
              {g.items.map(([q, a]) => (
                <details key={q} className="group px-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14.5px] text-zinc-800 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[14.5px] font-medium text-zinc-800">{q}</h3>
                    <Plus className="h-4 w-4 shrink-0 text-zinc-500 transition group-open:rotate-45" />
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
    <Wrap className="mt-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white px-6 py-16 text-center sm:py-20">
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-48 w-[60%] -translate-x-1/2 bg-[#2b84ff]/15 blur-3xl" />
          <h2 className="relative mx-auto max-w-2xl text-[clamp(28px,4.2vw,44px)] font-medium leading-[1.1] tracking-[-0.03em] !text-zinc-900">Start answering every call today.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-[15.5px] text-zinc-600">10 free AI minutes. No card needed. Set up in an afternoon.</p>
          <Link href={signedIn ? "/dashboard" : "/signup"} className={cn("relative mt-8 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-[14px] font-medium transition", BLUE)}>
            {signedIn ? "Open console" : "Get started"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </Wrap>
  )
}

function Footer() {
  const cols = [
    { h: "Product", l: [["Features", "#features"], ["How it works", "#how"], ["Pricing", "#pricing"]] },
    { h: "Company", l: [["FAQ", "#faq"], ["Sign in", "/login"], ["Create account", "/signup"]] },
    { h: "Resources", l: [["Answers", "/answers"], ["API docs", "/docs"], ["Privacy", "/privacy"]] },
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
            <ul className="mt-4 space-y-2.5 text-[13.5px]">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {h.startsWith("#") ? <a href={h} className="text-zinc-600 transition hover:text-zinc-900">{t}</a> : <Link href={h} className="text-zinc-600 transition hover:text-zinc-900">{t}</Link>}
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
    <div className="min-h-screen bg-white text-zinc-900 antialiased [color-scheme:light]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd(TIERS, FAQS)).replace(/</g, "\\u003c") }} />
      <Nav signedIn={signedIn} />
      <main>
        <Hero />
        <WorksWith />
        <Features />
        <How />
        <UseCases />
        <Pricing signedIn={signedIn} />
        <Faq />
        <Cta signedIn={signedIn} />
      </main>
      <Footer />
    </div>
  )
}
