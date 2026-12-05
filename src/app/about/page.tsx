import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CalendarCheck, Globe, Lock, Megaphone, MessageSquare, MicOff, PhoneCall, PhoneForwarded, Phone, UserX } from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero, RenderCard, SectionHead } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { SITE_URL, pageJsonLd } from "@/lib/seo"

const TITLE = "About CallPlus: AI Receptionist by Autobot360"
const DESCRIPTION = "CallPlus is Autobot360's AI receptionist for phone calls and WhatsApp, built for Indian businesses."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { type: "website", url: `${SITE_URL}/about`, title: TITLE, description: DESCRIPTION },
}

const DOES = [
  { icon: PhoneCall, title: "Picks up every call", body: "Phone calls and WhatsApp messages, day and night, in the caller's language." },
  { icon: Globe, title: "Speaks your customers' languages", body: "Understands 22 Indian languages and English, and speaks English and 10 Indian languages aloud." },
  { icon: CalendarCheck, title: "Books and calls back", body: "Books appointments, and calls people back when they ask." },
  { icon: Megaphone, title: "Runs outbound campaigns", body: "Only to people who agreed to hear from the business." },
  { icon: PhoneForwarded, title: "Hands the hard calls over", body: "Your team's phones ring, and whoever answers gets the full context." },
  { icon: MessageSquare, title: "Works without a phone", body: "Callers from other countries can talk to the agent from a web page, with no phone number." },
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
            src="/landing/call-network.webp"
            alt="A 3D phone handset at the centre of glowing sound waves, linked to call, chat, voice and calendar icons"
            width={1200}
            height={670}
            title="One line, every channel"
            priority
          />
        }
      />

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
        <h2 id="who-h" className="lp6-h2">
          Who is behind it.
        </h2>
        <div className="space-y-4 text-[16px] leading-relaxed text-[var(--l6-muted)]">
          <p>
            CallPlus is made by <b className="font-medium text-[var(--l6-ink)]">Autobot360</b>. The official site is <b className="font-medium text-[var(--l6-ink)]">callplus.autobot360.com</b>.
          </p>
          <p className="rounded-2xl bg-white p-4 text-[14px] shadow-[0_0_0_1px_var(--l6-line)]">It is not callplus.in and not callplusai.com.</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/answers/what-is-callplus" className="lp6-btn lp6-btn-light lp6-btn-sm">
              What is CallPlus? <ArrowRight className="h-3.5 w-3.5" aria-hidden />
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
