import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"
import { TIERS } from "@/lib/plans"
import { ABROAD_RATE, GST, MESSAGE_RATES, MINUTE_TIERS, OWN_LINE_RATE } from "@/lib/rates"

const PRICING_DESCRIPTION =
  "CallPlus pricing: pay per minute or message from a prepaid wallet, or choose a monthly plan from Free to Scale. 10 free AI minutes, no card. Prices exclude 18% GST."

export const metadata: Metadata = {
  title: "Pricing",
  description: PRICING_DESCRIPTION,
  alternates: { canonical: "/pricing" },
}

const rupee = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 })

export default function PricingPage() {
  const low = MINUTE_TIERS[0]
  const high = MINUTE_TIERS[MINUTE_TIERS.length - 1]
  return (
    <PublicFrame>
      <JsonLd
        data={pageJsonLd({
          path: "/pricing",
          name: "Pricing",
          description: PRICING_DESCRIPTION,
          extra: {
            mainEntity: {
              "@type": "OfferCatalog",
              name: "CallPlus monthly plans",
              itemListElement: TIERS.map((t) => ({
                "@type": "Offer",
                name: t.name,
                description: t.blurb,
                price: String(t.monthly),
                priceCurrency: "INR",
                priceSpecification: { "@type": "UnitPriceSpecification", price: String(t.monthly), priceCurrency: "INR", unitText: "month", valueAddedTaxIncluded: false },
                availability: "https://schema.org/InStock",
                url: "https://callplus.autobot360.com/pricing",
              })),
            },
          },
        })}
      />
      <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        Pay for what you use, or take a monthly plan. Answered calls start at {rupee(low.inbound)} a minute and fall to {rupee(high.inbound)} when your spend is high. Start free with 10 AI minutes and no card. Prices exclude GST of {Math.round(GST * 100)}%.
      </p>

      <section className="mt-10" aria-labelledby="payg">
        <h2 id="payg" className="text-xl font-semibold tracking-tight text-zinc-900">Pay as you use</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-700">
          Top up a wallet and pay by the minute or message. The minute rate depends on that month&apos;s spend.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-[14px]">
            <caption className="sr-only">Call minute rates before GST</caption>
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2 pr-4 font-medium">Monthly spend from</th>
                <th className="py-2 pr-4 font-medium">Answered call, per minute</th>
                <th className="py-2 font-medium">Outbound call, per minute</th>
              </tr>
            </thead>
            <tbody>
              {MINUTE_TIERS.map((t) => (
                <tr key={t.from} className="border-b border-zinc-100">
                  <td className="py-2 pr-4">{rupee(t.from)}</td>
                  <td className="py-2 pr-4">{rupee(t.inbound)}</td>
                  <td className="py-2">{rupee(t.outbound)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[15px] text-zinc-700">
          Browser calls and calls on a number connected through your own Exotel account are {rupee(OWN_LINE_RATE)} a minute. Calls to or from another country are {rupee(ABROAD_RATE)} a minute.
        </p>
        <p className="mt-2 text-[15px] text-zinc-700">
          Messages: WhatsApp {rupee(MESSAGE_RATES.whatsapp)}, SMS {rupee(MESSAGE_RATES.sms)}, email to customers {rupee(MESSAGE_RATES.email)}, each.
        </p>
      </section>

      <section className="mt-10" aria-labelledby="plans">
        <h2 id="plans" className="text-xl font-semibold tracking-tight text-zinc-900">Monthly plans</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {TIERS.map((t) => (
            <div key={t.name} className="rounded-xl border border-zinc-200 p-4">
              <h3 className="text-[16px] font-semibold text-zinc-900">{t.name}</h3>
              <p className="mt-0.5 text-[13px] text-zinc-500">{t.blurb}</p>
              <p className="mt-2 text-[22px] font-semibold text-zinc-900">
                {t.monthly === 0 ? "₹0" : rupee(t.monthly)}
                <span className="ml-1 text-[13px] font-normal text-zinc-500">{t.monthly === 0 ? "to start" : "a month"}</span>
              </p>
              <ul className="mt-3 space-y-1 text-[14px] text-zinc-700">
                {t.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[14px] text-zinc-600">
          Annual billing is ten months for twelve. Going past a plan&apos;s bundle can be billed as extra usage, an invoice a person in your business chooses to pay. We do not charge your card by ourselves.
        </p>
      </section>

      <section className="mt-10 text-[15px] leading-relaxed text-zinc-700" aria-labelledby="notes">
        <h2 id="notes" className="text-xl font-semibold tracking-tight text-zinc-900">Good to know</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>If your own keys do the hearing, the speaking and the reply, you pay those providers directly and that call is not charged again. If any one of the three is still ours, the minute is charged.</li>
          <li>Some premium voices that CallPlus supplies use extra minutes, shown before you switch.</li>
          <li>Phone numbers come from your own Exotel or Twilio account. CallPlus does not sell them.</li>
        </ul>
        <p className="mt-4">
          <Link href="/signup" className="rounded-lg bg-[#2b84ff] px-3 py-1.5 font-medium text-white hover:bg-[#1f6fe0]">Start free</Link>{" "}
          <Link href="/answers/callplus-pricing" className="ml-3 text-[#1f6fe0] hover:underline">Read the longer answer</Link>
        </p>
      </section>
    </PublicFrame>
  )
}
