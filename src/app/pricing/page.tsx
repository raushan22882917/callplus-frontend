import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BadgeIndianRupee, Mic, Phone, ReceiptText, Wallet } from "lucide-react"
import { Accordion } from "@/components/aceternity"
import { PricingPlans, V6Shell } from "@/components/landing/v6/landing-v6"
import { CtaBand, PageHero, SectionHead } from "@/components/landing/v6/page-kit"
import { JsonLd } from "@/components/seo/json-ld"
import { PER_MINUTE_OFFERS, SITE_URL, pageJsonLd } from "@/lib/seo"
import { TIERS } from "@/lib/plans"
import { GST, MESSAGE_RATES, MINUTE_TIERS, OWN_LINE_RATE } from "@/lib/rates"
import { Estimator } from "./estimator"

const TITLE = "AI Call Price in India: from ₹3.25 a Minute, Pay as You Go | CallPlus"
const PRICING_DESCRIPTION =
  "CallPlus AI calls cost ₹3.25 to ₹4 a minute answered and ₹3.75 to ₹5 outbound, from a prepaid wallet with no monthly fee. Top up from ₹100. WhatsApp ₹1.50, email ₹0.20. 10 free minutes. Prices exclude 18% GST."

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: PRICING_DESCRIPTION,
  alternates: { canonical: "/pricing" },
  openGraph: { type: "website", url: `${SITE_URL}/pricing`, title: TITLE, description: PRICING_DESCRIPTION },
}

const rupee = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
const gstPct = Math.round(GST * 100)

const FAQ = [
  {
    q: "What is the lowest price per minute?",
    a: `${rupee(MINUTE_TIERS[MINUTE_TIERS.length - 1].inbound)} a minute for an answered call and ${rupee(MINUTE_TIERS[MINUTE_TIERS.length - 1].outbound)} for an outbound call, on a top-up of ${rupee(MINUTE_TIERS[MINUTE_TIERS.length - 1].from)} or more. The smallest top-up, ${rupee(MINUTE_TIERS[0].from)}, gives ${rupee(MINUTE_TIERS[0].inbound)} and ${rupee(MINUTE_TIERS[0].outbound)}. There is no monthly fee on the wallet, and the balance never expires.`,
  },
  {
    q: "How is a call minute counted?",
    a: "Each call is rounded up to whole minutes, the way phone carriers bill. A 20-second call is one minute; a 61-second call is two. A call nobody answers costs nothing.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes. The Free plan gives you 10 AI call minutes once, 50 WhatsApp messages, one agent and one number, with no card and no time limit.",
  },
  {
    q: "What does a minute include?",
    a: "Hearing and speaking on the call, with CallPlus's Sarvam, is included in the minute. There are no speech keys to bring.",
  },
  {
    q: "Do you charge my card on your own?",
    a: "No. Going past a plan's bundle can be billed as extra usage: an invoice a person in your business chooses to pay.",
  },
  {
    q: "How does annual billing work?",
    a: "You pay for ten months and get twelve.",
  },
  {
    q: "Are prices inclusive of GST?",
    a: `No. Every price on this page excludes GST of ${gstPct}%, which is added to the invoice.`,
  },
]

export default function PricingPage() {
  const low = MINUTE_TIERS[0]
  const high = MINUTE_TIERS[MINUTE_TIERS.length - 1]
  return (
    <V6Shell>
      <JsonLd
        data={pageJsonLd({
          path: "/pricing",
          name: "Pricing",
          description: PRICING_DESCRIPTION,
          extra: {
            mainEntity: {
              "@type": "OfferCatalog",
              name: "CallPlus prices: pay as you go and monthly plans",
              itemListElement: [...PER_MINUTE_OFFERS, ...TIERS.map((t) => ({
                "@type": "Offer",
                name: t.name,
                description: t.blurb,
                price: String(t.monthly),
                priceCurrency: "INR",
                priceSpecification: { "@type": "UnitPriceSpecification", price: String(t.monthly), priceCurrency: "INR", unitText: "month", valueAddedTaxIncluded: false },
                availability: "https://schema.org/InStock",
                url: `${SITE_URL}/pricing`,
              }))],
            },
          },
        })}
      />

      <PageHero
        crumbs={[{ label: "Pricing" }]}
        kicker="Pricing"
        title={
          <>
            AI receptionist pricing, <span className="text-[var(--l6-soft)]">in rupees.</span>
          </>
        }
        lead={
          <p>
            Pay for what you use from a wallet, with no monthly fee. Answered calls are {rupee(low.inbound)} a minute and fall to {rupee(high.inbound)} on bigger top-ups; outbound calls {rupee(low.outbound)} to {rupee(high.outbound)}. Or take a monthly plan. Start free with 10 AI minutes and no card. Prices exclude GST of {gstPct}%.
          </p>
        }
        actions={
          <>
            <Link href="/signup" className="lp6-btn">
              Start free <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="#estimate" className="lp6-btn lp6-btn-light">
              Estimate your month
            </a>
          </>
        }
        aside={
          <ul className="lp6-stage grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Rates at a glance">
            {[
              { icon: Phone, big: `${rupee(high.inbound)}–${rupee(low.inbound)}`, label: "a minute for answered calls" },
              { icon: Mic, big: `${rupee(high.outbound)}–${rupee(low.outbound)}`, label: "a minute for outbound calls" },
              { icon: BadgeIndianRupee, big: rupee(MESSAGE_RATES.whatsapp), label: "a WhatsApp message" },
              { icon: Wallet, big: "10", label: "free AI minutes, no card" },
            ].map((f) => (
              <li key={f.label} className="rounded-2xl bg-white p-5 shadow-[0_0_0_1px_var(--l6-line)]">
                <f.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
                <p className="mt-4 text-[30px] font-normal leading-none tracking-[-0.04em] tabular-nums">{f.big}</p>
                <p className="mt-2 text-[13px] text-[var(--l6-muted)]">{f.label}</p>
              </li>
            ))}
          </ul>
        }
      />

      <section aria-labelledby="plans">
        <SectionHead id="plans" strong="Monthly plans." soft="A bundle of minutes and messages each month." className="!pb-4" />
        <PricingPlans labelledBy="plans" />
        <p className="lp6-inner py-6 text-[13.5px] leading-relaxed text-[var(--l6-muted)]">
          Annual billing is ten months for twelve. Going past a plan&apos;s bundle can be billed as extra usage, an invoice a person in your business chooses to pay. We do not charge your card by ourselves.
        </p>
      </section>

      <section aria-labelledby="payg">
        <SectionHead
          id="payg"
          strong="Pay as you use."
          soft="Top up a wallet, pay by the minute or message."
          intro="The minute rate is set by the size of your top-up: the more you add, the less each minute costs, until your next top-up."
        />
        <div className="lp6-inner grid grid-cols-1 gap-8 pb-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="lp6-table-wrap !mt-0">
            <table className="lp6-table min-w-[420px]">
              <caption>Call minute rates before GST</caption>
              <thead>
                <tr>
                  <th scope="col">Top-up from</th>
                  <th scope="col">Answered call, per minute</th>
                  <th scope="col">Outbound call, per minute</th>
                </tr>
              </thead>
              <tbody>
                {MINUTE_TIERS.map((t) => (
                  <tr key={t.from}>
                    <td className="tabular-nums">{rupee(t.from)}</td>
                    <td className="tabular-nums">{rupee(t.inbound)}</td>
                    <td className="tabular-nums">{rupee(t.outbound)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3">
            <ul className="grid grid-cols-3 gap-3" aria-label="Message rates before GST">
              {[
                { label: "WhatsApp", v: MESSAGE_RATES.whatsapp },
                { label: "SMS", v: MESSAGE_RATES.sms },
                { label: "Email", v: MESSAGE_RATES.email },
              ].map((m) => (
                <li key={m.label} className="rounded-2xl bg-white p-4 shadow-[0_0_0_1px_var(--l6-line)]">
                  <p className="text-[12.5px] text-[var(--l6-muted)]">{m.label}</p>
                  <p className="mt-2 text-[24px] leading-none tracking-[-0.03em] tabular-nums">{rupee(m.v)}</p>
                  <p className="mt-1 text-[11.5px] text-[var(--l6-muted)]">a message</p>
                </li>
              ))}
            </ul>
            <p className="rounded-2xl bg-white p-4 text-[14px] leading-relaxed text-[var(--l6-muted)] shadow-[0_0_0_1px_var(--l6-line)]">
              <b className="font-medium text-[var(--l6-ink)]">{rupee(OWN_LINE_RATE)} a minute</b> for browser calls and calls on a number from your own Vobiz account.
            </p>
          </div>
        </div>
      </section>

      <section id="estimate" aria-labelledby="estimate-h" className="scroll-mt-20">
        <SectionHead id="estimate-h" strong="Estimate your month." soft="Move the sliders to see the bill." className="!pb-8" />
        <Estimator />
      </section>

      <section aria-labelledby="notes-h">
        <SectionHead id="notes-h" strong="Good to know." className="!pb-8" />
        <ul className="lp6-cells grid grid-cols-1 md:grid-cols-3">
          {[
            { icon: Mic, title: "Speech is included", body: "Every call hears and speaks with CallPlus's Sarvam, included in the minute. There are no speech keys to bring." },
            { icon: Phone, title: "Phone numbers", body: "On a paid plan, request one and CallPlus assigns it from its own Vobiz account. Or connect your own Vobiz account and add your number." },
            { icon: ReceiptText, title: "No surprise charges", body: "Extra usage arrives as an invoice someone in your business chooses to pay. The wallet balance never expires." },
          ].map((n) => (
            <li key={n.title} className="lp6-cell">
              <n.icon className="h-5 w-5 text-[var(--l6-brand)]" aria-hidden />
              <h3 className="mt-5 text-[16px] font-medium">{n.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--l6-muted)]">{n.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pricing-faq-h" className="lp6-inner grid grid-cols-1 gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <h2 id="pricing-faq-h" className="lp6-h2">
            Pricing questions, <span className="text-[var(--l6-soft)]">answered.</span>
          </h2>
          <Link href="/answers/callplus-pricing" className="lp6-btn lp6-btn-light lp6-btn-sm mt-6">
            Read the longer answer <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <div className="lp6-faq">
          <Accordion items={FAQ} idPrefix="pricing-faq" />
        </div>
      </section>

      <CtaBand body="Start free with 10 AI minutes. No card needed." secondary={{ href: "/contact", label: "Enterprise: talk to us" }} />
    </V6Shell>
  )
}
