import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { PublicFrame } from "@/components/seo/public-frame"
import { ANSWERS, ANSWERS_UPDATED, type Answer, answerUrl, englishUrl, getAnswer } from "@/lib/answers"
import { SITE_NAME, SITE_URL } from "@/lib/seo"

type Params = { slug: string }

export function generateStaticParams(): Params[] {
  return ANSWERS.map((answer) => ({ slug: answer.slug }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const answer = getAnswer(slug)
  if (!answer) return {}
  const languages: Record<string, string> = { "x-default": englishUrl(answer) }
  const english = answer.translationOf ? getAnswer(answer.translationOf) : answer
  if (english) {
    languages["en-IN"] = answerUrl(english.slug)
    for (const [locale, translated] of Object.entries(english.translations ?? {})) languages[locale] = answerUrl(translated)
  }
  return {
    title: { absolute: `${answer.question} | ${SITE_NAME}` },
    description: answer.description,
    alternates: { canonical: `/answers/${answer.slug}`, languages },
    openGraph: { type: "article", url: answerUrl(answer.slug), title: answer.question, description: answer.description },
  }
}

function graphFor(answer: Answer) {
  const url = answerUrl(answer.slug)
  const steps = answer.sections.flatMap((section) => section.steps ?? [])
  const graph: object[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "CallPlus", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Answers", item: `${SITE_URL}/answers` },
        { "@type": "ListItem", position: 3, name: answer.question, item: url },
      ],
    },
    {
      "@type": "Article",
      headline: answer.question,
      description: answer.direct,
      datePublished: ANSWERS_UPDATED,
      dateModified: ANSWERS_UPDATED,
      inLanguage: answer.locale ?? "en-IN",
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
      publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icons/icon.svg` },
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["#direct-answer", "h1"] },
    },
    {
      "@type": "FAQPage",
      mainEntity: [{
        "@type": "Question",
        name: answer.question,
        acceptedAnswer: { "@type": "Answer", text: answer.direct },
      }],
    },
  ]
  if (steps.length) {
    graph.push({
      "@type": "HowTo",
      name: answer.question,
      step: steps.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
    })
  }
  return { "@context": "https://schema.org", "@graph": graph }
}

export default async function AnswerPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const answer = getAnswer(slug)
  if (!answer) notFound()
  const english = answer.translationOf ? getAnswer(answer.translationOf) : answer
  return (
    <PublicFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graphFor(answer)).replace(/</g, "\\u003c") }} />
      <article lang={answer.locale ?? "en-IN"}>
        <p className="text-[12.5px] text-zinc-500">
          <Link href="/answers" className="hover:text-zinc-800">Answers</Link>
          <span> · updated {ANSWERS_UPDATED}</span>
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900">{answer.question}</h1>
        <p id="direct-answer" className="mt-4 text-[16.5px] leading-relaxed text-zinc-800">{answer.direct}</p>
        {english && (answer.locale || english.translations) ? (
          <p className="mt-3 text-[13px] text-zinc-500">
            {answer.locale ? <Link href={`/answers/${english.slug}`} className="underline">English</Link> : <span>English</span>}
            {Object.entries(english.translations ?? {}).map(([locale, translated]) => (
              <span key={locale}>
                {" · "}
                {translated === answer.slug ? <span>हिन्दी</span> : <Link href={`/answers/${translated}`} className="underline">हिन्दी</Link>}
              </span>
            ))}
          </p>
        ) : null}
        {answer.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[15px] leading-relaxed text-zinc-700">{paragraph}</p>
            ))}
            {section.steps ? (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-zinc-700">
                {section.steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            ) : null}
            {section.table ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13.5px]">
                  <caption className="mb-2 text-left text-[13px] text-zinc-500">{section.table.caption}</caption>
                  <thead>
                    <tr className="border-b border-zinc-300">
                      {section.table.headers.map((header) => (
                        <th key={header} scope="col" className="py-2 pr-4 font-semibold text-zinc-900">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row) => (
                      <tr key={row.join("|")} className="border-b border-zinc-200">
                        {row.map((cell, i) => (
                          <td key={cell + i} className="py-2 pr-4 text-zinc-700">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        ))}
        <nav aria-label="Related answers" className="mt-12 border-t border-zinc-200 pt-6">
          <h2 className="text-[13px] font-medium uppercase tracking-[0.1em] text-zinc-500">Related</h2>
          <ul className="mt-3 space-y-2 text-[15px]">
            {answer.related.map((slug) => {
              const related = getAnswer(slug)
              return related ? (
                <li key={slug}><Link href={`/answers/${slug}`} className="text-[#1f6fe0] hover:underline">{related.question}</Link></li>
              ) : null
            })}
          </ul>
        </nav>
      </article>
    </PublicFrame>
  )
}
