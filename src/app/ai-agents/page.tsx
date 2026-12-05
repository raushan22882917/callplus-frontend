import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { AGENTS } from "@/components/landing/v5/content"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { JsonLd } from "@/components/seo/json-ld"
import { AI_AGENT_PAGES } from "@/lib/ai-agents"
import { SITE_URL, pageJsonLd } from "@/lib/seo"
import { AgentCard } from "./agent-bits"

const TITLE = "Ready-made AI Agents for Indian Businesses | CallPlus"
const DESCRIPTION =
  "AI phone agents for clinics, salons, real estate, schools, restaurants, labs, D2C brands and more. Each answers calls in Indian languages and books, follows up and hands off."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/ai-agents" },
  openGraph: { type: "website", url: `${SITE_URL}/ai-agents`, title: TITLE, description: DESCRIPTION },
}

export default function AiAgentsPage() {
  const data = pageJsonLd({
    path: "/ai-agents",
    name: "Ready-made AI agents",
    description: DESCRIPTION,
    extra: {
      mainEntity: {
        "@type": "ItemList",
        itemListElement: AI_AGENT_PAGES.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.heading, url: `${SITE_URL}/ai-agents/${p.slug}` })),
      },
    },
  })
  return (
    <V6Shell>
      <JsonLd data={data} />
      <section aria-labelledby="agents-h1" className="lp6-inner pb-12 pt-14 sm:pt-20">
        <p className="lp6-kicker">AI agents</p>
        <h1 id="agents-h1" className="lp6-h1 mt-4 max-w-[18ch] !text-[clamp(2.4rem,5.4vw,4.4rem)]">
          Ready-made AI agents for Indian businesses
        </h1>
        <p className="mt-6 max-w-[40rem] text-[17px] leading-relaxed text-[var(--l6-muted)]">
          Each agent answers phone calls and WhatsApp in your customer&apos;s language, does the work for your kind of business, and rings your team with the transcript when a person is needed. Pick one, teach it your prices and timings, and go live.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup" className="lp6-btn">
            Start free <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/pricing" className="lp6-btn lp6-btn-light">
            See pricing
          </Link>
        </div>
      </section>
      <section aria-label="All agents" className="lp6-inner border-t border-[var(--l6-line)] py-14">
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {AI_AGENT_PAGES.map((p) => {
            const a = AGENTS.find((x) => x.role === p.role)
            return a ? <AgentCard key={p.slug} agent={a} slug={p.slug} heading={p.heading} /> : null
          })}
        </ul>
        <p className="mt-10 text-center text-[14px] text-[var(--l6-muted)]">
          Don&apos;t see your business? Every agent starts from plain words, so you can build your own after you{" "}
          <Link href="/signup" className="font-medium text-[var(--l6-ink)] underline underline-offset-4">
            start free
          </Link>
          .
        </p>
      </section>
    </V6Shell>
  )
}
