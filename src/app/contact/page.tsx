import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd, SUPPORT_EMAIL } from "@/lib/seo"

export const metadata: Metadata = {
  title: "Contact and support",
  description: "How to reach CallPlus by Autobot360 for help, billing questions and security reports.",
  alternates: { canonical: "/contact" },
}

export default function ContactPage() {
  return (
    <PublicFrame>
      <JsonLd data={pageJsonLd({ path: "/contact", name: "Contact and support", description: "How to reach CallPlus by Autobot360 for help, billing questions and security reports.", kind: "ContactPage" })} />
      <h1 className="text-3xl font-semibold tracking-tight">Contact and support</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        Write to <a className="text-[#1f6fe0] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for help with CallPlus, billing, or to report a security problem.
      </p>
      <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-zinc-700">
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">What to include</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>The email you sign in with and your workspace name.</li>
            <li>What you were doing and what happened instead. A screenshot helps.</li>
            <li>For a call or message problem, the time and the number it involved. Do not send passwords or API keys.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Other places to look first</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><Link href="/answers" className="text-[#1f6fe0] hover:underline">Answers</Link>: how setup, pricing, numbers and handover work.</li>
            <li><Link href="/docs" className="text-[#1f6fe0] hover:underline">API documentation</Link> for developers.</li>
            <li><Link href="/security" className="text-[#1f6fe0] hover:underline">Security</Link> to report a vulnerability.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">If you were called or messaged by a business</h2>
          <p className="mt-2">
            Ask that business. It decides what happens to your details and has its own privacy link. See our <Link href="/privacy" className="text-[#1f6fe0] hover:underline">privacy page</Link>.
          </p>
        </section>
      </div>
    </PublicFrame>
  )
}
