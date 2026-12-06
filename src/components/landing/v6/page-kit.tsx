/* Building blocks for the public pages inside V6Shell (pricing, docs, answers, about, contact):
   a page hero with a breadcrumb, two-tone section headings and a closing call to action.
   Server components, no motion of their own; the float on the robot stops for reduced motion. */

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export type Crumb = { href?: string; label: string }

export function Crumbs({ items }: { items: Crumb[] }) {
  const all: Crumb[] = [{ href: "/", label: "CallPlus" }, ...items]
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-[13px] text-[var(--l6-muted)]">
        {all.map((c, i) => {
          const last = i === all.length - 1
          return (
            <li key={c.label} className="flex items-center gap-1">
              {i > 0 ? <ChevronRight className="h-3.5 w-3.5" aria-hidden /> : null}
              {c.href && !last ? (
                <Link href={c.href} className="hover:text-[var(--l6-ink)]">
                  {c.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cn(last && "text-[var(--l6-ink)]")}>
                  {c.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Breadcrumb, kicker, the page's one H1, a lead paragraph (#direct-answer for answer engines), actions, and optional art. */
export function PageHero({
  crumbs,
  kicker,
  title,
  lead,
  actions,
  aside,
  note,
}: {
  crumbs: Crumb[]
  kicker: string
  title: React.ReactNode
  lead: React.ReactNode
  actions?: React.ReactNode
  aside?: React.ReactNode
  note?: React.ReactNode
}) {
  return (
    <section
      aria-labelledby="page-h1"
      className={cn("lp6-inner grid grid-cols-1 gap-12 pb-16 pt-10 sm:pb-20 sm:pt-14", aside && "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center")}
    >
      <div>
        <Crumbs items={crumbs} />
        <p className="lp6-kicker mt-8">{kicker}</p>
        <h1 id="page-h1" className="lp6-h1 mt-4 max-w-[16ch] !text-[clamp(2.4rem,5.4vw,4.4rem)]">
          {title}
        </h1>
        <div id="direct-answer" className="mt-6 max-w-[40rem] text-[17px] leading-relaxed text-[var(--l6-muted)]">
          {lead}
        </div>
        {actions ? <div className="mt-8 flex flex-wrap gap-3">{actions}</div> : null}
        {note ? <p className="mt-4 text-[13px] text-[var(--l6-muted)]">{note}</p> : null}
      </div>
      {aside ? <div>{aside}</div> : null}
    </section>
  )
}

/** A full-width hairline, then a two-tone H2 and an optional intro. */
export function SectionHead({ id, strong, soft, intro, className }: { id: string; strong: string; soft?: string; intro?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("lp6-inner border-t border-[var(--l6-line)] pb-10 pt-16 sm:pt-20", className)}>
      <h2 id={id} className="lp6-h2 max-w-3xl">
        {strong} {soft ? <span className="text-[var(--l6-soft)]">{soft}</span> : null}
      </h2>
      {intro ? <div className="mt-4 max-w-[40rem] text-[15.5px] leading-relaxed text-[var(--l6-muted)]">{intro}</div> : null}
    </div>
  )
}

/** A 3D render in the landing's stage frame, with the "Example" style window bar. */
export function RenderCard({ src, alt, width, height, title, priority }: { src: string; alt: string; width: number; height: number; title: string; priority?: boolean }) {
  return (
    <div className="lp6-stage">
      <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_0_0_1px_var(--l6-line),0_30px_60px_-34px_rgba(17,18,20,0.45)]">
        <div className="flex items-center gap-2 border-b border-[var(--l6-line)] px-3.5 py-2.5 text-[12px] font-medium text-[var(--l6-muted)]">
          <span className="flex gap-1.5" aria-hidden>
            <i className="h-2 w-2 rounded-full bg-[var(--l6-line-strong)]" />
            <i className="h-2 w-2 rounded-full bg-[var(--l6-line-strong)]" />
            <i className="h-2 w-2 rounded-full bg-[var(--l6-line-strong)]" />
          </span>
          <span className="ml-1">{title}</span>
        </div>
        <Image src={src} alt={alt} width={width} height={height} priority={priority} sizes="(min-width: 1024px) 560px, 92vw" className="h-auto w-full" />
      </div>
    </div>
  )
}

/** The closing band: headline, one line, two buttons and the floating robot. */
export function CtaBand({
  strong = "Never miss a call",
  soft = "again.",
  body = "Start free with 10 AI minutes. No card needed.",
  secondary = { href: "/contact", label: "Talk to us" },
}: {
  strong?: string
  soft?: string
  body?: string
  secondary?: { href: string; label: string }
}) {
  return (
    <section aria-labelledby="page-cta-h" className="lp6-cta border-t border-[var(--l6-line)]">
      <div className="lp6-inner relative grid grid-cols-1 items-center gap-10 py-20 sm:py-24 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="text-center md:text-left">
          <h2 id="page-cta-h" className="lp6-h1 !text-[clamp(2.1rem,5vw,3.6rem)]">
            {strong} <span className="text-[var(--l6-soft)]">{soft}</span>
          </h2>
          <p className="mt-5 text-[16px] text-[var(--l6-muted)]">{body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link href="/signup" className="lp6-btn">
              Start free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href={secondary.href} className="lp6-btn lp6-btn-light">
              {secondary.label}
            </Link>
          </div>
        </div>
        <div className="mx-auto w-[150px] sm:w-[190px]">
          <div className="lp6-float-0 overflow-hidden rounded-3xl border border-[var(--l6-line)] bg-white p-1.5 shadow-[0_24px_40px_-20px_rgba(17,18,20,0.22)]">
            <Image src="/landing/human-specialist-cta.jpg" alt="Friendly CallPlus call specialist" width={600} height={800} sizes="190px" className="h-auto w-full rounded-2xl object-cover" />
          </div>
        </div>
      </div>
    </section>
  )
}
