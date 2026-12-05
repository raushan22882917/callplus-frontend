import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ArrowUpRight, Rss } from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { ANSWERS, ANSWERS_UPDATED } from "@/lib/answers"
import { SITE_URL } from "@/lib/seo"

const TITLE = "Answers About CallPlus: Pricing, Languages, Setup | CallPlus"
const DESCRIPTION = "Direct answers about CallPlus: what it is, what it costs, which Indian languages it speaks, and how a number is connected."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/answers", types: { "application/rss+xml": "/answers/feed.xml" } },
  openGraph: { type: "website", url: `${SITE_URL}/answers`, title: TITLE, description: DESCRIPTION },
}

const updated = new Date(ANSWERS_UPDATED).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

export default function AnswersPage() {
  const graph = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Answers about CallPlus",
    itemListElement: ANSWERS.map((answer, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: answer.question,
      url: `${SITE_URL}/answers/${answer.slug}`,
    })),
  }
  return (
    <V6Shell>
      <JsonLd data={graph} />

      <PageHero
        crumbs={[{ label: "Answers" }]}
        kicker={`Answers · updated ${updated}`}
        title={
          <>
            Answers <span className="text-[var(--l6-soft)]">about CallPlus.</span>
          </>
        }
        lead={
          <p>
            CallPlus is Autobot360&apos;s AI receptionist at callplus.autobot360.com. It answers phone calls and WhatsApp for Indian businesses. These pages state what it does, what it costs, and what it does not do. They are not a ranking of other products.
          </p>
        }
        actions={
          <>
            <Link href="/signup" className="lp6-btn">
              Start free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="/answers/feed.xml" className="lp6-btn lp6-btn-light">
              <Rss className="h-4 w-4" aria-hidden /> RSS feed
            </a>
          </>
        }
      />

      <section aria-label="All answers" className="border-t border-[var(--l6-line)]">
        <ul className="lp6-cells grid grid-cols-1 border-y-0 sm:grid-cols-2">
          {ANSWERS.map((answer) => (
            <li key={answer.slug} className="lp6-cell group relative !border-b !border-[var(--l6-line)]" lang={answer.locale ?? "en-IN"}>
              {answer.locale ? <span className="lp6-tag mb-4 inline-block">हिन्दी</span> : null}
              <h2 className="flex items-start justify-between gap-3 text-[19px] font-normal leading-snug tracking-[-0.02em]">
                <Link href={`/answers/${answer.slug}`} className="after:absolute after:inset-0 group-hover:underline">
                  {answer.question}
                </Link>
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--l6-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
              </h2>
              <p className="mt-2.5 line-clamp-3 text-[14px] leading-relaxed text-[var(--l6-muted)]">{answer.direct}</p>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand strong="Still have a question?" soft="Ask us." body="Email support with your question, or start free and try it yourself." secondary={{ href: "/contact", label: "Contact support" }} />
    </V6Shell>
  )
}
