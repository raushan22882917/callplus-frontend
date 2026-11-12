import "@/components/landing/neu.css"
import { ReactNode } from "react"
import Link from "next/link"
import { Check, Phone } from "lucide-react"
import { Mozilla_Headline, Mozilla_Text } from "next/font/google"
import { AuthScene } from "@/components/art/scenes"

const headline = Mozilla_Headline({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-mozilla-headline", display: "swap" })
const text = Mozilla_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mozilla-text", display: "swap" })

const POINTS = [
  "10 free AI call minutes. No card needed.",
  "Hears 22 Indian languages and English.",
  "Hands off to your team with the full context.",
]

/** Form on the left, a glimpse of the product on the right. The panel is hidden on phones. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${headline.variable} ${text.variable} theme-paper lp lp-auth grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]`}>
      <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link href="/" className="flex w-fit items-center gap-2 text-[15px] font-semibold tracking-tight text-zinc-900">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-gradient-to-b from-[#4aa8ff] to-[#2b84ff]">
            <Phone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
          </span>
          CallPlus
        </Link>

        <main className="flex flex-1 items-center justify-center py-8 lp-auth-main">
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <p className="text-xs text-zinc-500">&copy; {new Date().getFullYear()} CallPlus. AI voice and WhatsApp call center.</p>
      </div>

      {/* Pinned to the window and sized to fit it, so the checklist is never cut off on a laptop. */}
      <aside className="lp-auth-aside relative hidden self-start overflow-hidden lg:sticky lg:top-0 lg:block lg:h-screen" aria-hidden="true">
        <div className="relative flex h-full flex-col justify-center px-12 xl:px-20">
          <div className="mx-auto w-full max-w-[440px]">
            <div className="lp-raised-dark lp-auth-scene mb-5 overflow-hidden p-4">
              <AuthScene className="mx-auto w-full max-w-[360px]" />
            </div>
            <div className="lp-raised-dark lp-auth-chat p-5">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 font-semibold text-zinc-900">
                  <span className="lp-led" />
                  +91 98•• ••4210
                </span>
                <span className="tabular-nums text-zinc-500">Hindi · English · 00:07</span>
              </div>

              <div className="mt-4 space-y-2.5 text-[13.5px] leading-snug">
                <p className="lp-inset-dark max-w-[78%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-zinc-700">Can I get an appointment tomorrow morning?</p>
                <p className="lp-key-on-dark ml-auto max-w-[82%] rounded-2xl rounded-br-md px-3.5 py-2.5">
                  Yes, 10:30 is free. Shall I book it and send the details on WhatsApp?
                </p>
                <p className="lp-inset-dark max-w-[40%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-zinc-700">Please do.</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-200 pt-4 text-[12.5px]">
                <span className="lp-inset-dark rounded-full px-3 py-1.5 text-emerald-600">Booked for 10:30</span>
                <span className="lp-inset-dark rounded-full px-3 py-1.5 text-emerald-600">WhatsApp sent</span>
              </div>
            </div>

            <ul className="mt-6 space-y-3 lp-auth-points">
              {POINTS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[14.5px] text-zinc-600">
                  <span className="lp-inset-dark mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-emerald-600">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  )
}
