import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Globe,
  HeartPulse,
  Lock,
  Megaphone,
  MessageSquare,
  MicOff,
  Phone,
  PhoneCall,
  PhoneForwarded,
  Scissors,
  ShoppingBag,
  Sparkles,
  UserX,
} from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero, RenderCard, SectionHead } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { SITE_URL, pageJsonLd } from "@/lib/seo"

const TITLE = "About CallPlus: AI Receptionist by Autobot360"
const DESCRIPTION =
  "CallPlus is Autobot360's AI receptionist for phone calls and WhatsApp, built for Indian businesses across 22 Indian languages and English."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: `${SITE_URL}/about`, title: TITLE, description: DESCRIPTION },
}

const METRICS = [
  { value: "22", label: "Indian languages understood, plus English" },
  { value: "11", label: "Languages spoken aloud with natural voices" },
  { value: "24/7", label: "First-ring pickup, including nights and Sundays" },
  { value: "10 mins", label: "Free AI minutes to test in your browser" },
]

const DOES = [
  { icon: PhoneCall, title: "Picks up every call", body: "Phone calls and WhatsApp messages, day and night, in the caller's language." },
  { icon: Globe, title: "Speaks your customers' languages", body: "Understands 22 Indian languages and English, and speaks English and 10 Indian languages aloud." },
  { icon: CalendarCheck, title: "Books and calls back", body: "Books appointments, and calls people back when they ask." },
  { icon: Megaphone, title: "Runs outbound campaigns", body: "Only to people who agreed to hear from the business." },
  { icon: PhoneForwarded, title: "Hands the hard calls over", body: "Your team's phones ring, and whoever answers gets the full context." },
  { icon: MessageSquare, title: "Works without a phone", body: "Callers from other countries can talk to the agent from a web page, with no phone number." },
]

const INDUSTRIES = [
  {
    icon: HeartPulse,
    title: "Clinics & diagnostics",
    body: "Handles doctor timings, appointment slots, home sample pickups, and patient reminders in Hindi, English, and regional languages.",
    href: "/ai-agents/clinic-receptionist",
  },
  {
    icon: Scissors,
    title: "Salons, spas & studios",
    body: "Takes hair, spa, and nail bookings while your stylists are with clients, then sends the location pin and confirmation on WhatsApp.",
    href: "/ai-agents/salon-front-desk",
  },
  {
    icon: Building2,
    title: "Real estate & coaching",
    body: "Answers property or course enquiries after hours, qualifies budget and area, and books site visits or demo classes.",
    href: "/ai-agents/property-enquiry-agent",
  },
  {
    icon: ShoppingBag,
    title: "D2C & local services",
    body: "Replies to order status, repair visit bookings, and polite payment reminders with a direct UPI pay link.",
    href: "/ai-agents/d2c-support-desk",
  },
]

const BEHAVES = [
  { icon: Lock, title: "Separate workspaces", body: "Each business's data is kept in its own workspace, apart from every other." },
  { icon: MicOff, title: "Recording off by default", body: "Call recording is off until the workspace turns it on." },
  { icon: UserX, title: "Opt-in marketing only", body: "Marketing goes only to people who opted in, and replying STOP removes someone everywhere." },
  { icon: Phone, title: "Indian numbers through Vobiz", body: "On a paid plan, CallPlus assigns a +91 number from its own Vobiz account, or the business connects its own Vobiz account." },
]

export default function AboutPage() {
  return (
    <V6Shell>
      <JsonLd data={pageJsonLd({ path: "/about", name: "About CallPlus", description: DESCRIPTION, kind: "AboutPage" })} />

      <PageHero
        crumbs={[{ label: "About" }]}
        kicker="About CallPlus"
        title={
          <>
            An AI receptionist, <span className="text-[var(--l6-soft)]">made for India.</span>
          </>
        }
        lead={
          <p>
            CallPlus is Autobot360&apos;s AI receptionist. It answers phone calls and WhatsApp for a business, in 22 Indian languages and English, and hands the hard questions to a person with the full context.
          </p>
        }
        actions={
          <>
            <Link href="/signup" className="lp6-btn">
              Start free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/contact" className="lp6-btn lp6-btn-light">
              Contact us
            </Link>
          </>
        }
        note="10 free AI minutes. No card needed."
        aside={
          <RenderCard
            src="/landing/human-receptionist.jpg"
            alt="Indian business receptionist managing live calls and appointment bookings with CallPlus"
            width={1376}
            height={768}
            title="Front desk · Calls & WhatsApp"
            priority
          />
        }
      />

      <section aria-label="Key numbers" className="border-t border-[var(--l6-line)]">
        <ul className="lp6-cells grid grid-cols-2 lg:grid-cols-4">
          {METRICS.map((m) => (
            <li key={m.value} className="lp6-cell">
              <p className="text-[clamp(1.85rem,3.4vw,2.6rem)] font-medium leading-none tracking-[-0.03em] text-[var(--l6-ink)]">
                {m.value}
              </p>
              <p className="mt-2.5 text-[13.5px] leading-snug text-[var(--l6-muted)]">{m.label}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="why-h"
        className="lp6-inner grid grid-cols-1 gap-10 border-t border-[var(--l6-line)] py-20 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16"
      >
        <div>
          <p className="lp6-kicker">Why we built it</p>
          <h2 id="why-h" className="lp6-h2 mt-3">
            Built for real Indian conversations, <span className="text-[var(--l6-soft)]">not rigid phone trees.</span>
          </h2>
        </div>
        <div className="space-y-4 text-[16px] leading-relaxed text-[var(--l6-muted)]">
          <p>
            Most small and mid-sized businesses in India run on the phone. A patient calls a clinic before 9 am, a bride-to-be calls a salon while the front desk is busy, or a buyer enquires about a flat on Sunday evening. When nobody picks up, that customer simply calls the next business on Google.
          </p>
          <p>
            Old IVR menus—&ldquo;Press 1 for appointments, press 2 for timings&rdquo;—frustrate callers, and hiring a 24/7 multilingual desk is out of reach for most teams. Real callers mix Hindi and English in the same sentence, interrupt mid-way, ask for a callback in 5 minutes, and expect the address or booking link on WhatsApp right after hanging up.
          </p>
          <p className="text-[var(--l6-ink)]">
            CallPlus bridges that gap: an AI receptionist that sounds natural, understands regional accents, handles bookings and follow-ups from your own price list and policies, and passes tricky calls straight to your team with a full summary.
          </p>
        </div>
      </section>

      <section aria-labelledby="does-h">
        <SectionHead id="does-h" strong="What it does." soft="The front desk, on every channel." className="!pb-8" />
        <ul className="lp6-cells grid grid-cols-1 md:grid-cols-3">
          {DOES.map((d) => (
            <li key={d.title} className="lp6-cell">
              <d.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
              <h3 className="mt-5 text-[16px] font-medium">{d.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{d.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="industries-h">
        <SectionHead
          id="industries-h"
          strong="Who uses CallPlus."
          soft="Ready-made agents for everyday businesses."
          intro="Start with a ready-made template for your industry, tune your timings and prices in plain words, and go live in one sitting."
          className="!pb-8"
        />
        <ul className="lp6-cells grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRIES.map((ind) => (
            <li key={ind.title} className="lp6-cell flex flex-col justify-between">
              <div>
                <ind.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
                <h3 className="mt-5 text-[16px] font-medium">{ind.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{ind.body}</p>
              </div>
              <Link href={ind.href} className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--l6-ink)] hover:underline">
                View agent <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="behave-h">
        <SectionHead id="behave-h" strong="How it is built to behave." soft="Careful with your customers by default." className="!pb-8" />
        <ul className="lp6-cells grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {BEHAVES.map((b, i) => (
            <li key={b.title} className="lp6-cell">
              <span className="lp6-step-num" aria-hidden>
                0{i + 1}
              </span>
              <h3 className="mt-6 flex items-center gap-2 text-[16px] font-medium">
                <b.icon className="h-4 w-4 text-[var(--l6-brand)]" aria-hidden /> {b.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{b.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="who-h" className="lp6-inner grid grid-cols-1 gap-10 border-t border-[var(--l6-line)] py-20 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <p className="lp6-kicker">Company</p>
          <h2 id="who-h" className="lp6-h2 mt-3">
            Who is behind it.
          </h2>
        </div>
        <div className="space-y-4 text-[16px] leading-relaxed text-[var(--l6-muted)]">
          <p>
            CallPlus is built and operated by <b className="font-medium text-[var(--l6-ink)]">Autobot360</b>. Our official web address is{" "}
            <b className="font-medium text-[var(--l6-ink)]">callplus.autobot360.com</b>.
          </p>
          <p className="flex items-start gap-2.5 rounded-2xl bg-white p-4 text-[14px] shadow-[0_0_0_1px_var(--l6-line)]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--l6-brand)]" aria-hidden />
            <span>
              Official domain notice: CallPlus is <b className="font-medium text-[var(--l6-ink)]">callplus.autobot360.com</b> — it is not callplus.in and not callplusai.com.
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/answers/what-is-callplus" className="lp6-btn lp6-btn-light lp6-btn-sm">
              What is CallPlus? <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
            <Link href="/ai-agents" className="lp6-btn lp6-btn-light lp6-btn-sm">
              Browse AI agents
            </Link>
            <Link href="/pricing" className="lp6-btn lp6-btn-light lp6-btn-sm">
              Pricing
            </Link>
            <Link href="/security" className="lp6-btn lp6-btn-light lp6-btn-sm">
              Security
            </Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </V6Shell>
  )
}
