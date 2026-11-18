import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd, SUPPORT_EMAIL } from "@/lib/seo"

export const metadata: Metadata = {
  title: "Security",
  description: "How CallPlus keeps each workspace's data apart and protected, and how to report a vulnerability.",
  alternates: { canonical: "/security" },
}

const POINTS = [
  ["Workspaces are isolated", "Every workspace's data sits behind row-level rules in the database, so one workspace cannot read another's even if a query is wrong."],
  ["Keys are stored encrypted", "API keys and tokens you connect (telephony, WhatsApp, speech and email providers) are stored encrypted, not in plain text."],
  ["Encrypted in transit", "The site and API are served over HTTPS with HSTS, and send security headers such as a content security policy and no framing."],
  ["Limits on abuse", "Sign-in and public endpoints are rate limited. Concurrent calls and spend can be capped per workspace."],
  ["An audit trail", "Important actions in a workspace, such as launching a campaign or recording consent, are written to an audit log."],
  ["Privacy by default", "Call recording is off until turned on. Consent and opt-outs are recorded, and STOP applies across channels."],
] as const

export default function SecurityPage() {
  return (
    <PublicFrame>
      <JsonLd data={pageJsonLd({ path: "/security", name: "Security", description: "How CallPlus keeps each workspace's data apart and protected, and how to report a vulnerability.", kind: "WebPage" })} />
      <h1 className="text-3xl font-semibold tracking-tight">Security</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        CallPlus keeps each workspace&apos;s data apart, stores the keys you connect encrypted, and serves everything over HTTPS. To report a vulnerability, email{" "}
        <a className="text-[#1f6fe0] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-zinc-700">
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">How data is protected</h2>
          <dl className="mt-3 space-y-4">
            {POINTS.map(([term, text]) => (
              <div key={term}>
                <dt className="font-medium text-zinc-900">{term}</dt>
                <dd className="mt-0.5">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">Reporting a vulnerability</h2>
          <p className="mt-2">
            Email <a className="text-[#1f6fe0] hover:underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with what you found and how to reproduce it. Please do not access other people&apos;s data, disrupt the service, or publish details before we have had a chance to fix it. Our machine-readable contact is at <a className="text-[#1f6fe0] hover:underline" href="/.well-known/security.txt">/.well-known/security.txt</a>.
          </p>
        </section>
        <p>
          We do not claim any security certification on this page. See also <Link href="/privacy" className="text-[#1f6fe0] hover:underline">privacy</Link> and the <Link href="/terms" className="text-[#1f6fe0] hover:underline">terms</Link>.
        </p>
      </div>
    </PublicFrame>
  )
}
