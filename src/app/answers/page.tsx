import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { ANSWERS, ANSWERS_UPDATED } from "@/lib/answers"
import { SITE_URL } from "@/lib/seo"

export const metadata: Metadata = {
  title: "Answers about CallPlus",
  description: "Direct answers about CallPlus: what it is, what it costs, which Indian languages it speaks, and how a number is connected.",
  alternates: { canonical: "/answers", types: { "application/rss+xml": "/answers/feed.xml" } },
}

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
    <PublicFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }} />
      <p className="text-[12.5px] font-medium uppercase tracking-[0.12em] text-zinc-500">Answers · updated {ANSWERS_UPDATED}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900">Answers about CallPlus</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        CallPlus is Autobot360&apos;s AI receptionist at callplus.autobot360.com. It answers phone calls and WhatsApp for Indian businesses. These pages state what it does, what it costs, and what it does not do. They are not a ranking of other products.
      </p>
      <div className="mt-10 divide-y divide-zinc-200 border-y border-zinc-200">
        {ANSWERS.map((answer) => (
          <article key={answer.slug} className="py-5" lang={answer.locale ?? "en-IN"}>
            <h2 className="text-[17px] font-semibold text-zinc-900">
              <Link href={`/answers/${answer.slug}`} className="hover:underline">{answer.question}</Link>
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-zinc-600">{answer.direct}</p>
          </article>
        ))}
      </div>
    </PublicFrame>
  )
}
