import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, Crumbs } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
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
  const org = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL }
  // No HowTo node: Google retired HowTo rich results, so the steps stay as visible text on the page.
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
      image: `${SITE_URL}/opengraph-image`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      author: org,
      publisher: org,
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
  return { "@context": "https://schema.org", "@graph": graph }
}

const updatedLabel = new Date(ANSWERS_UPDATED).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/** An id for each section heading so the contents list can link to it. */
const sectionId = (heading: string, i: number) => `s${i + 1}-` + heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)

export default async function AnswerPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const answer = getAnswer(slug)
  if (!answer) notFound()
  const english = answer.translationOf ? getAnswer(answer.translationOf) : answer
  const related = answer.related.map((r) => getAnswer(r)).filter((r): r is Answer => Boolean(r))
  return (
    <V6Shell>
      <JsonLd data={graphFor(answer)} />
      <article lang={answer.locale ?? "en-IN"}>
        <header className="lp6-inner pb-12 pt-10 sm:pb-16 sm:pt-14">
          <Crumbs items={[{ href: "/answers", label: "Answers" }, { label: answer.question }]} />
          <p className="lp6-kicker mt-8">Answer · updated {updatedLabel}</p>
          <h1 className="lp6-h1 mt-4 max-w-[22ch] !text-[clamp(2.2rem,4.8vw,3.8rem)]">{answer.question}</h1>
          <p id="direct-answer" className="mt-6 max-w-[44rem] rounded-2xl bg-white p-5 text-[17px] leading-relaxed shadow-[0_0_0_1px_var(--l6-line),0_20px_40px_-30px_rgba(17,18,20,0.35)] sm:p-6">
            {answer.direct}
          </p>
          {english && (answer.locale || english.translations) ? (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-[var(--l6-muted)]">
              <span>Read in</span>
              {answer.locale ? (
                <Link href={`/answers/${english.slug}`} className="lp6-tag hover:text-[var(--l6-ink)]" lang="en">
                  English
                </Link>
              ) : (
                <span className="lp6-tag lp6-tag-brand" aria-current="page" lang="en">
                  English
                </span>
              )}
              {Object.entries(english.translations ?? {}).map(([locale, translated]) =>
                translated === answer.slug ? (
                  <span key={locale} className="lp6-tag lp6-tag-brand" aria-current="page" lang="hi">
                    हिन्दी
                  </span>
                ) : (
                  <Link key={locale} href={`/answers/${translated}`} className="lp6-tag hover:text-[var(--l6-ink)]" lang="hi">
                    हिन्दी
                  </Link>
                ),
              )}
            </p>
          ) : null}
        </header>

        <div className="lp6-inner grid grid-cols-1 gap-12 border-t border-[var(--l6-line)] py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
          <div className="lp6-prose max-w-[44rem]">
            {answer.sections.map((section, i) => (
              <section key={section.heading} aria-labelledby={sectionId(section.heading, i)}>
                <h2 id={sectionId(section.heading, i)}>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.steps ? (
                  <ol>
                    {section.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                ) : null}
                {section.table ? (
                  <div className="lp6-table-wrap">
                    <table className="lp6-table">
                      <caption>{section.table.caption}</caption>
                      <thead>
                        <tr>
                          {section.table.headers.map((header) => (
                            <th key={header} scope="col">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.table.rows.map((row) => (
                          <tr key={row.join("|")}>
                            {row.map((cell, j) => (
                              <td key={cell + j}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </section>
            ))}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {answer.sections.length > 1 ? (
              <nav aria-label="On this page" className="lp6-toc">
                <p className="mb-3 text-[12px] font-medium uppercase tracking-wider text-[var(--l6-muted)]">On this page</p>
                {answer.sections.map((section, i) => (
                  <a key={section.heading} href={`#${sectionId(section.heading, i)}`}>
                    {section.heading}
                  </a>
                ))}
              </nav>
            ) : null}
            <div className="lp6-ai-card !p-5">
              <p className="text-[15px] font-medium">Try it on your own line</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--l6-muted)]">10 free AI minutes. No card needed.</p>
              <Link href="/signup" className="lp6-btn lp6-btn-sm mt-4">
                Start free <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </aside>
        </div>
      </article>

      {related.length ? (
        <nav aria-labelledby="related-h">
          <div className="lp6-inner border-t border-[var(--l6-line)] pb-8 pt-16">
            <h2 id="related-h" className="lp6-h2">
              Related <span className="text-[var(--l6-soft)]">answers.</span>
            </h2>
          </div>
          <ul className="lp6-cells grid grid-cols-1 md:grid-cols-3">
            {related.slice(0, 3).map((r) => (
              <li key={r.slug} className="lp6-cell group relative" lang={r.locale ?? "en-IN"}>
                <h3 className="flex items-start justify-between gap-3 text-[17px] font-normal leading-snug">
                  <Link href={`/answers/${r.slug}`} className="after:absolute after:inset-0 group-hover:underline">
                    {r.question}
                  </Link>
                  <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--l6-muted)]" aria-hidden />
                </h3>
                <p className="mt-2 line-clamp-3 text-[13.5px] leading-relaxed text-[var(--l6-muted)]">{r.direct}</p>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <CtaBand secondary={{ href: "/answers", label: "All answers" }} />
    </V6Shell>
  )
}
