import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ArrowUpRight, BookOpen, Braces, Mail, ReceiptText, ShieldCheck, LifeBuoy } from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero, SectionHead } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { SITE_URL, SUPPORT_EMAIL, pageJsonLd } from "@/lib/seo"

const TITLE = "Contact CallPlus Support | Autobot360"
const DESCRIPTION = "How to reach CallPlus by Autobot360 for help, billing questions and security reports."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: { type: "website", url: `${SITE_URL}/contact`, title: TITLE, description: DESCRIPTION },
}

const INCLUDE = [
  { title: "Who you are", body: "The email you sign in with and your workspace name." },
  { title: "What happened", body: "What you were doing and what happened instead. A screenshot helps." },
  { title: "For a call or message", body: "The time and the number it involved. Do not send passwords or API keys." },
]

const LOOK_FIRST = [
  { href: "/answers", icon: BookOpen, title: "Answers", body: "How setup, pricing, numbers and handover work." },
  { href: "/docs", icon: Braces, title: "API documentation", body: "Endpoints, webhooks and test keys for developers." },
  { href: "/security", icon: ShieldCheck, title: "Security", body: "How to report a vulnerability." },
]

export default function ContactPage() {
  return (
    <V6Shell>
      <JsonLd data={pageJsonLd({ path: "/contact", name: "Contact and support", description: DESCRIPTION, kind: "ContactPage" })} />

      <PageHero
        crumbs={[{ label: "Contact" }]}
        kicker="Contact and support"
        title={
          <>
            Contact CallPlus <span className="text-[var(--l6-soft)]">support.</span>
          </>
        }
        lead={
          <p>
            Write to{" "}
            <a className="font-medium text-[var(--l6-ink)] underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>{" "}
            for help with CallPlus, billing, or to report a security problem.
          </p>
        }
        actions={
          <a href={`mailto:${SUPPORT_EMAIL}`} className="lp6-btn">
            <Mail className="h-4 w-4" aria-hidden /> Email support
          </a>
        }
        aside={
          <div className="lp6-stage">
            <ul className="grid grid-cols-1 gap-3" aria-label="What to write to us about">
              {[
                { icon: LifeBuoy, title: "Help with CallPlus", body: "Setup, agents, numbers and calls." },
                { icon: ReceiptText, title: "Billing", body: "Plans, the wallet and invoices." },
                { icon: ShieldCheck, title: "Security reports", body: "Something that looks unsafe." },
              ].map((c) => (
                <li key={c.title} className="flex items-start gap-3.5 rounded-2xl bg-white p-4 shadow-[0_0_0_1px_var(--l6-line)]">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--l6-tint)] text-[var(--l6-brand)]">
                    <c.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[15px] font-medium">{c.title}</span>
                    <span className="block text-[13.5px] text-[var(--l6-muted)]">{c.body}</span>
                  </span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--l6-ink)] px-4 py-3.5 text-white">
                <span className="text-[13.5px] text-white/70">All three go to</span>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[14px] font-medium hover:underline">
                  {SUPPORT_EMAIL}
                </a>
              </li>
            </ul>
          </div>
        }
      />

      <section aria-labelledby="include-h">
        <SectionHead id="include-h" strong="What to include." soft="So we can help on the first reply." className="!pb-8" />
        <ol className="lp6-cells grid grid-cols-1 md:grid-cols-3">
          {INCLUDE.map((s, i) => (
            <li key={s.title} className="lp6-cell">
              <span className="lp6-step-num" aria-hidden>
                0{i + 1}
              </span>
              <h3 className="mt-6 text-[16px] font-medium">{s.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="first-h">
        <SectionHead id="first-h" strong="Other places to look first." soft="The answer may already be written down." className="!pb-8" />
        <ul className="lp6-cells grid grid-cols-1 md:grid-cols-3">
          {LOOK_FIRST.map((l) => (
            <li key={l.href} className="lp6-cell group relative">
              <l.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
              <h3 className="mt-5 flex items-center gap-1.5 text-[16px] font-medium">
                <Link href={l.href} className="after:absolute after:inset-0 group-hover:underline">
                  {l.title}
                </Link>
                <ArrowUpRight className="h-4 w-4 text-[var(--l6-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{l.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="called-h" className="lp6-inner grid grid-cols-1 gap-10 border-t border-[var(--l6-line)] py-20 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <h2 id="called-h" className="lp6-h2">
          Called or messaged <span className="text-[var(--l6-soft)]">by a business?</span>
        </h2>
        <div className="space-y-4 text-[16px] leading-relaxed text-[var(--l6-muted)]">
          <p>Ask that business. It decides what happens to your details and has its own privacy link.</p>
          <Link href="/privacy" className="lp6-btn lp6-btn-light lp6-btn-sm">
            Our privacy page <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </section>

      <CtaBand secondary={{ href: "/answers", label: "Read the answers" }} />
    </V6Shell>
  )
}
