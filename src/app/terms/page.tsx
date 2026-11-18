import type { Metadata } from "next"
import Link from "next/link"
import { PublicFrame } from "@/components/seo/public-frame"
import { JsonLd } from "@/components/seo/json-ld"
import { pageJsonLd } from "@/lib/seo"

export const metadata: Metadata = {
  title: "Terms of service",
  description:
    "The terms for using CallPlus by Autobot360: your account, billing, acceptable use, calling and messaging rules, voice cloning, and what we are and are not responsible for.",
  alternates: { canonical: "/terms" },
}

const UPDATED = "14 November 2026"

const SECTIONS: { id: string; heading: string; body: string[] }[] = [
  {
    id: "using-callplus",
    heading: "Using CallPlus",
    body: [
      "CallPlus is a service from Autobot360 that answers phone calls and WhatsApp messages with an AI agent for your business. By creating an account or using the service you agree to these terms. If you use it for a company, you confirm you can bind that company.",
      "You must give correct sign-up details, keep your password and API keys private, and tell us quickly if you think someone else has used them. You are responsible for what happens in your workspace, including what your team members and your AI agents say and do.",
    ],
  },
  {
    id: "billing",
    heading: "Plans, wallet and billing",
    body: [
      "You can start free with 10 AI minutes and no card. After that you either pay per use from a prepaid wallet or choose a monthly plan. Prices are shown on the pricing section of our home page and are before GST of 18%.",
      "Calls and messages are charged by the unit shown there (for example, whole minutes for calls). Some premium voice, speech or AI providers that we supply use extra minutes, and the app shows this before you switch. If your own keys do the hearing, the speaking and the reply, you pay those providers directly and that call is not charged by us again. If any one of the three is still ours, the minute is charged.",
      "If your usage goes beyond a plan, we may issue an invoice for the extra usage. A person in your business pays it. We do not charge your card by ourselves. A top-up to your wallet is not refundable once used. Taxes and the invoice we issue follow Indian GST rules.",
    ],
  },
  {
    id: "your-numbers",
    heading: "Phone numbers and carriers",
    body: [
      "CallPlus does not sell Indian phone numbers. Numbers come from your own Exotel account, after Exotel's KYC, or from a Twilio account you already have. You are responsible for your agreements with those providers and for any charges they make.",
    ],
  },
  {
    id: "calling-rules",
    heading: "Calling, WhatsApp and email rules",
    body: [
      "You are responsible for having the right to contact the people you contact. That includes their consent, registration of your sender and templates (such as DLT in India), the do-not-disturb list, and WhatsApp's own business rules. Marketing messages on WhatsApp go only to people who have opted in, and you must record that opt-in. When someone replies STOP, we stop messaging them on every channel.",
      "Marketing email must carry your business name and postal address and an unsubscribe link, and we remove people who unsubscribe or whose address bounces or complains.",
      "Automated calls need you to declare your calling numbers first. Do not use CallPlus for spam, scams, harassment, threats, impersonating a person or organisation without their permission, or anything unlawful.",
    ],
  },
  {
    id: "recording-and-ai",
    heading: "Recording, transcripts and AI answers",
    body: [
      "Call recording is off until you turn it on. Transcripts of conversations are kept so your team can take over a call and review it. You must tell people when a call is recorded and follow the laws that apply to recording in the places you and they are.",
      "The AI agent can make mistakes. It is not a lawyer, doctor, financial adviser or an emergency service, and it must not be relied on for emergencies. You are responsible for checking the instructions you give it and for how you use what it says.",
    ],
  },
  {
    id: "voice-cloning",
    heading: "Voice cloning",
    body: [
      "You may clone only your own voice or the voice of someone who has clearly agreed. You will be asked to confirm this, and the confirmation is stored with the clone. Do not clone a voice to mislead people or to impersonate someone. We may remove a clone and suspend an account that breaks this rule.",
    ],
  },
  {
    id: "your-data",
    heading: "Your data and privacy",
    body: [
      "Your workspace's data belongs to you and is kept apart from other workspaces. We use it to run the service for you. You are the business responsible for the personal data of the people you call or message, and they ask you, not us, for access, correction or deletion. See the ",
    ],
  },
  {
    id: "providers",
    heading: "Third-party services",
    body: [
      "CallPlus works with providers such as Exotel, Twilio, Meta (WhatsApp), Sarvam, Deepgram, ElevenLabs, Resend, Brevo and Razorpay. Their terms apply to the part of the service they provide. We are not responsible for their outages or changes, though we try to tell you when we can.",
    ],
  },
  {
    id: "availability",
    heading: "Availability and changes",
    body: [
      "We work to keep CallPlus running but do not promise it will always be available or error-free. We may change or end features, and we will try to give notice of a change that affects you in a significant way. You may stop using CallPlus at any time.",
    ],
  },
  {
    id: "ending",
    heading: "Suspension and ending",
    body: [
      "We may suspend or close an account that breaks these terms, puts others at risk, or does not pay. When an account is closed, you can ask for your data, and we delete it after the period needed for law and accounts.",
    ],
  },
  {
    id: "liability",
    heading: "Liability",
    body: [
      "To the extent the law allows, the service is provided as it is. We are not liable for indirect or consequential loss, such as lost profit or lost business, and our total liability for a claim is limited to what you paid us in the three months before it. Nothing here limits a liability that cannot be limited by law.",
    ],
  },
  {
    id: "law",
    heading: "Law and changes to these terms",
    body: [
      "These terms are governed by the laws of India, and the courts of India decide disputes about them. We may update these terms. The date at the top shows when they last changed, and continuing to use CallPlus after a change means you accept it.",
    ],
  },
]

export default function TermsPage() {
  return (
    <PublicFrame>
      <JsonLd data={pageJsonLd({ path: "/terms", name: "Terms of service", description: "The terms for using CallPlus by Autobot360: your account, billing, acceptable use, calling and messaging rules, voice cloning, and what we are and are not responsible for.", kind: "WebPage" })} />
      <h1 className="text-3xl font-semibold tracking-tight">Terms of service</h1>
      <p id="direct-answer" className="mt-4 text-[16px] leading-relaxed text-zinc-700">
        These are the terms for using CallPlus by Autobot360. In short: you are responsible for who you contact and what your AI agent says, you pay for what you use, and we keep each workspace&apos;s data apart.
      </p>
      <p className="mt-2 text-[13px] text-zinc-500">Last updated {UPDATED}</p>
      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px]">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="text-[#1f6fe0] hover:underline">
            {s.heading}
          </a>
        ))}
      </nav>
      <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-zinc-700">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`}>
            <h2 id={`${s.id}-h`} className="text-xl font-semibold tracking-tight text-zinc-900">
              {s.heading}
            </h2>
            <div className="mt-2 space-y-3">
              {s.body.map((p, i) => (
                <p key={i}>
                  {p}
                  {s.id === "your-data" && i === s.body.length - 1 ? (
                    <Link href="/privacy" className="text-[#1f6fe0] hover:underline">
                      privacy page
                    </Link>
                  ) : null}
                  {s.id === "your-data" && i === s.body.length - 1 ? "." : null}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PublicFrame>
  )
}
