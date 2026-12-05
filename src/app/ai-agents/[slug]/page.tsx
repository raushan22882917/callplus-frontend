import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Check, ChevronRight, Globe, IndianRupee, Mic, PhoneForwarded, Sparkles } from "lucide-react"
import { Accordion } from "@/components/aceternity"
import { AGENTS, HOME_FAQ } from "@/components/landing/v5/content"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { JsonLd } from "@/components/seo/json-ld"
import { AI_AGENT_PAGES, AI_AGENTS_UPDATED, type AgentPage, getAgentPage } from "@/lib/ai-agents"
import { TIERS } from "@/lib/plans"
import { SITE_NAME, SITE_URL } from "@/lib/seo"
import { AgentArt, AgentCard, Transcript } from "../agent-bits"

type Params = { slug: string }

export const dynamicParams = false

export function generateStaticParams(): Params[] {
  return AI_AGENT_PAGES.map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const page = getAgentPage(slug)
  if (!page) return {}
  const url = `${SITE_URL}/ai-agents/${page.slug}`
  return {
    title: { absolute: page.metaTitle },
    description: page.description,
    alternates: { canonical: `/ai-agents/${page.slug}` },
    openGraph: { type: "website", url, title: page.metaTitle, description: page.description },
    twitter: { card: "summary_large_image", title: page.metaTitle, description: page.description },
  }
}

function graphFor(page: AgentPage) {
  const url = `${SITE_URL}/ai-agents/${page.slug}`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: page.heading,
        description: page.description,
        inLanguage: "en-IN",
        dateModified: AI_AGENTS_UPDATED,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        about: { "@id": `${SITE_URL}/#app` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", "#agent-summary"] },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "AI agents", item: `${SITE_URL}/ai-agents` },
          { "@type": "ListItem", position: 3, name: page.role, item: url },
        ],
      },
    ],
  }
}

const starter = TIERS.find((t) => t.monthly > 0)

export default async function AgentDetailPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const page = getAgentPage(slug)
  const agent = page && AGENTS.find((a) => a.role === page.role)
  if (!page || !agent) notFound()
  const others = AI_AGENT_PAGES.filter((p) => p.slug !== page.slug).slice(0, 3)
  const cost = HOME_FAQ.find((f) => f.q.startsWith("How much"))
  const faqs = cost ? [...page.faqs, cost] : page.faqs

  return (
    <V6Shell>
      <JsonLd data={graphFor(page)} />

      {/* Hero */}
      <section aria-labelledby="agent-h1" className="lp6-inner grid grid-cols-1 gap-12 pb-20 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center">
        <div>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-[13px] text-[var(--l6-muted)]">
              <li>
                <Link href="/" className="hover:text-[var(--l6-ink)]">
                  CallPlus
                </Link>
              </li>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <li>
                <Link href="/ai-agents" className="hover:text-[var(--l6-ink)]">
                  AI agents
                </Link>
              </li>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <li aria-current="page" className="text-[var(--l6-ink)]">
                {page.role}
              </li>
            </ol>
          </nav>
          <p className="lp6-kicker mt-8">Ready-made agent · {page.role}</p>
          <h1 id="agent-h1" className="lp6-h1 mt-4 !text-[clamp(2.4rem,5.2vw,4.2rem)]">
            {page.heading}
          </h1>
          <p id="agent-summary" className="mt-6 max-w-[38rem] text-[17px] leading-relaxed text-[var(--l6-muted)]">
            {page.summary}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="lp6-btn">
              Start free with this agent <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/pricing" className="lp6-btn lp6-btn-light">
              See pricing
            </Link>
          </div>
          <p className="mt-4 text-[13px] text-[var(--l6-muted)]">10 free AI minutes. No card needed.</p>
        </div>
        <div className="lp6-stage">
          <div className="lp6-agent">
            <AgentArt agent={agent} className="!h-[190px]" />
            <div className="p-5">
              <p className="text-[12.5px] font-medium uppercase tracking-wide text-[var(--l6-muted)]">Made for</p>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {page.forWhom.map((w) => (
                  <li key={w} className="flex items-start gap-2 text-[14px]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--l6-brand)]" strokeWidth={2.5} aria-hidden /> {w}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--l6-line)] pt-4">
                {agent.tags.map((t) => (
                  <span key={t} className="lp6-tag">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What it handles */}
      <section aria-labelledby="agent-jobs-h">
        <div className="lp6-inner border-t border-[var(--l6-line)] pb-10 pt-20">
          <h2 id="agent-jobs-h" className="lp6-h2 max-w-3xl">
            What it handles. <span className="text-[var(--l6-soft)]">On every call, day and night.</span>
          </h2>
        </div>
        <ul className="lp6-cells grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {page.jobs.map((j, i) => (
            <li key={j.title} className="lp6-cell">
              <span className="lp6-step-num" aria-hidden>
                0{i + 1}
              </span>
              <h3 className="mt-6 text-[16px] font-medium">{j.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{j.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* A call */}
      <section aria-labelledby="agent-call-h" className="lp6-inner grid grid-cols-1 gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <h2 id="agent-call-h" className="lp6-h2">
            Hear a call. <span className="text-[var(--l6-soft)]">In {page.callLanguage}, from the first ring to WhatsApp.</span>
          </h2>
          <div className="lp6-stage mt-8">
            <Transcript lines={page.call} title={`${page.role} · ${page.callLanguage}`} />
          </div>
          <p className="mt-3 text-[12.5px] text-[var(--l6-muted)]">An example call. Names, prices and times are illustrations; your agent uses yours.</p>
        </div>
        <div className="space-y-5 lg:pt-28">
          <div className="lp6-ai-card !p-5">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold">
              <Sparkles className="h-4 w-4 text-[var(--l6-brand)]" aria-hidden /> After the call
            </p>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              {page.afterCall.map((a) => (
                <li key={a} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" strokeWidth={3} aria-hidden /> {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-[0_0_0_1px_var(--l6-line)]">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold">
              <Mic className="h-4 w-4 text-[var(--l6-brand)]" aria-hidden /> On every call
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--l6-muted)]">
              Callers can interrupt it, and it listens. If someone asks to be called later, it calls at that time and tries again if nobody answers.
            </p>
          </div>
        </div>
      </section>

      {/* Handoff + teach */}
      <section aria-label="Working with your team" className="lp6-cells grid grid-cols-1 md:grid-cols-2">
        <div className="lp6-cell">
          <h2 className="flex items-center gap-2 text-[20px] font-normal tracking-[-0.02em]">
            <PhoneForwarded className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden /> When it hands over to your team
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--l6-muted)]">Your team&apos;s phones ring, and the first person to answer gets the full transcript.</p>
          <ul className="mt-5 space-y-2.5 text-[14.5px]">
            {page.handoff.map((h) => (
              <li key={h} className="flex gap-2.5">
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--l6-muted)]" aria-hidden /> {h}
              </li>
            ))}
          </ul>
        </div>
        <div className="lp6-cell">
          <h2 className="flex items-center gap-2 text-[20px] font-normal tracking-[-0.02em]">
            <Sparkles className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden /> What you teach it
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--l6-muted)]">In plain words, in the console. Then test it in your browser before any customer calls.</p>
          <ul className="mt-5 space-y-2.5 text-[14.5px]">
            {page.teach.map((t) => (
              <li key={t} className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--l6-brand)]" strokeWidth={2.5} aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Facts */}
      <ul aria-label="At a glance" className="lp6-cells grid grid-cols-1 border-t-0 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Globe, big: "22", label: "Indian languages understood, plus English" },
          { icon: Mic, big: "11", label: "Languages spoken aloud, English and 10 Indian" },
          { icon: IndianRupee, big: starter ? `₹${starter.monthly.toLocaleString("en-IN")}` : "Free", label: "A month for the Starter plan, or pay per minute" },
          { icon: Sparkles, big: "10", label: "Free AI minutes to try it, no card needed" },
        ].map((f) => (
          <li key={f.label} className="lp6-cell">
            <f.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
            <p className="mt-4 text-[36px] font-normal leading-none tracking-[-0.04em] tabular-nums">{f.big}</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--l6-muted)]">{f.label}</p>
          </li>
        ))}
      </ul>

      {/* FAQ */}
      <section aria-labelledby="agent-faq-h" className="lp6-inner grid grid-cols-1 gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <h2 id="agent-faq-h" className="lp6-h2">
            Questions about the {page.role.toLowerCase()}.
          </h2>
          <Link href="/answers" className="lp6-btn lp6-btn-light lp6-btn-sm mt-6">
            More answers <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <Accordion items={faqs} idPrefix={`agent-${page.slug}-faq`} />
      </section>

      {/* Other agents */}
      <section aria-labelledby="agent-more-h" className="lp6-inner border-t border-[var(--l6-line)] py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="agent-more-h" className="lp6-h2">
            More ready-made agents
          </h2>
          <Link href="/ai-agents" className="lp6-btn lp6-btn-light lp6-btn-sm">
            See all agents
          </Link>
        </div>
        <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {others.map((o) => {
            const a = AGENTS.find((x) => x.role === o.role)
            return a ? <AgentCard key={o.slug} agent={a} slug={o.slug} heading={o.heading} /> : null
          })}
        </ul>
      </section>

      {/* Closing */}
      <section aria-labelledby="agent-cta-h" className="lp6-cta border-t border-[var(--l6-line)]">
        <div className="lp6-inner relative py-20 text-center sm:py-24">
          <h2 id="agent-cta-h" className="lp6-h1 !text-[clamp(2rem,4.6vw,3.4rem)]">
            Put the {page.role.toLowerCase()} <span className="text-[var(--l6-soft)]">to work today.</span>
          </h2>
          <p className="mt-4 text-[16px] text-[var(--l6-muted)]">Start free with 10 AI minutes. No card needed.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="lp6-btn">
              Start free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/contact" className="lp6-btn lp6-btn-light">
              Talk to us
            </Link>
          </div>
        </div>
      </section>
    </V6Shell>
  )
}
