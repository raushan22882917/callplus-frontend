import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: "About CallPlus",
  description: "CallPlus is Autobot360's AI receptionist for phone calls and WhatsApp, built for Indian businesses.",
  alternates: { canonical: "/about" },
}

export default function AboutPage() {
  return (
    <PublicFrame>
      <JsonLd data={pageJsonLd({ path: "/about", name: "About CallPlus", description: "CallPlus is Autobot360's AI receptionist for phone calls and WhatsApp, built for Indian businesses.", kind: "AboutPage" })} />
      <h1 className="text-3xl font-semibold tracking-tight">About CallPlus</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        CallPlus is Autobot360&apos;s AI receptionist. It answers phone calls and WhatsApp for a business, in 22 Indian languages and English, and hands the hard questions to a person with the full context.
      </p>
      <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-zinc-700">
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">What it does</h2>
          <p className="mt-2">
            It picks up calls and WhatsApp messages, speaks English and 10 Indian languages aloud, books appointments, calls people back when they ask, and runs outbound campaigns to people who agreed to hear from the business. Callers from other countries can also talk to the agent from a web page, with no phone number.
          </p>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">How it is built to behave</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Each business&apos;s data is kept in its own workspace, apart from every other.</li>
            <li>Call recording is off until the workspace turns it on.</li>
            <li>Marketing goes only to people who opted in, and replying STOP removes someone everywhere.</li>
            <li>Phone numbers come from the business&apos;s own Exotel or Twilio account. CallPlus does not sell Indian numbers.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Who is behind it</h2>
          <p className="mt-2">
            CallPlus is made by Autobot360. Official site: callplus.autobot360.com. It is not callplus.in and not callplusai.com.
          </p>
        </section>
        <p>
          <Link href="/signup" className="text-[#1f6fe0] hover:underline">Start free</Link> with 10 AI minutes and no card, or <Link href="/contact" className="text-[#1f6fe0] hover:underline">contact us</Link>.
        </p>
      </div>
    </PublicFrame>
  )
}
