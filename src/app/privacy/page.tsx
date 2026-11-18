import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: "Privacy",
  description: "Each CallPlus workspace is isolated. Call recording stays off until that workspace turns it on.",
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <PublicFrame>
      <JsonLd data={pageJsonLd({ path: "/privacy", name: "Privacy", description: "Each CallPlus workspace is isolated. Call recording stays off until that workspace turns it on.", kind: "WebPage" })} />
      <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        Each CallPlus workspace is kept apart from the others. Call recording is off until someone in that workspace turns it on.
      </p>
      <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-zinc-700">
        <p>
          A person who was called, or who wrote on WhatsApp, asks the business that contacted them. That business has its own privacy link for access, correction, and deletion. CallPlus does not publish one link that opens every workspace.
        </p>
        <p>
          The transcript can still exist when recording is off, because the team uses it when a person takes over the call. Audio is a separate choice.
        </p>
        <p>
          <Link href="/answers/call-recording-and-privacy" className="text-[#1f6fe0] hover:underline">Read the longer answer</Link>
        </p>
      </div>
    </PublicFrame>
  )
}
