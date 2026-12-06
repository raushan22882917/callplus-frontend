import "@/components/landing/neu.css"
import "./auth.css"
import { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarCheck, Check, MessageCircle, Phone } from "lucide-react"
import { mozillaHeadline as headline, mozillaText as text } from "../mozilla-fonts"
import { Ribbon } from "@/components/landing/v6/ribbon"

const POINTS = [
  "10 free AI call minutes. No card needed.",
  "Understands 22 Indian languages and English.",
  "Hands off to your team with the full transcript.",
]

/** Form on the left; on wide screens a showcase on the right: the 3D receptionist render, a floating
 *  robot and the results of an example call, over the landing page's ribbon. Same paper and framing
 *  as the landing (v6). Phones get a slim strip above the form instead of the showcase. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${headline.variable} ${text.variable} theme-paper lp lp-auth au grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]`}>
      <div className="au-left flex min-h-screen flex-col px-6 py-7 sm:px-12 lg:px-16">
        <Link href="/" className="flex w-fit items-center gap-2 rounded-lg text-[16px] font-semibold tracking-tight text-[var(--au-ink)]">
          <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-[var(--au-ink)]">
            <Phone className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
          </span>
          CallPlus
        </Link>

        <div className="au-strip mt-6" aria-hidden="true">
          <Image src="/landing/human-specialist-cta.jpg" alt="" width={112} height={112} sizes="56px" className="au-strip-robot h-12 w-12 rounded-xl object-cover" priority />
          <div>
            <p className="text-[13.5px] font-medium text-[var(--au-ink)]">Your AI receptionist is ready</p>
            <p className="text-[12.5px] text-[var(--au-muted)]">Answers calls and WhatsApp in your language.</p>
          </div>
        </div>

        <main className="lp-auth-main flex flex-1 items-center justify-center py-8">
          <div className="au-card w-full max-w-[440px]">{children}</div>
        </main>

        <p className="text-xs text-[var(--au-muted)]">&copy; {new Date().getFullYear()} Autobot360. CallPlus is a product of Autobot360.</p>
      </div>

      {/* Pinned to the window and sized to fit it, so nothing is cut off on a laptop. */}
      <aside className="au-aside relative hidden self-start overflow-hidden lg:sticky lg:top-0 lg:block lg:h-screen" aria-hidden="true">
        <Ribbon className="au-ribbon" />
        <div className="relative z-10 flex h-full flex-col justify-center px-12 xl:px-20">
          <div className="mx-auto w-full max-w-[480px]">
            <div className="au-stage au-rise">
              <div className="au-window">
                <div className="au-window-bar">
                  <span className="flex gap-1.5">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="lp-led" /> Live call · Hindi
                  </span>
                  <span className="au-example">Example</span>
                </div>
                <Image src="/landing/human-receptionist.jpg" alt="CallPlus receptionist answering a live call" width={1376} height={768} sizes="480px" className="au-render object-cover" priority />
              </div>

              <div className="au-chip au-chip-a au-float-1">
                <span className="au-chip-icon bg-[#10b981]">
                  <CalendarCheck className="h-3.5 w-3.5" />
                </span>
                <span>
                  <b>Booked for 10:30</b>
                  <small>Tomorrow, with Dr. Mehta</small>
                </span>
              </div>
              <div className="au-chip au-chip-b au-float-2">
                <span className="au-chip-icon bg-[#25D366]">
                  <MessageCircle className="h-3.5 w-3.5" />
                </span>
                <span>
                  <b>WhatsApp sent</b>
                  <small>Details and directions</small>
                </span>
              </div>
              <Image src="/landing/human-specialist-cta.jpg" alt="" width={260} height={340} sizes="130px" className="au-robot au-float-0 rounded-2xl border border-white/60 object-cover shadow-xl" />
            </div>

            <h2 className="au-h2 au-rise au-d1 mt-10">
              Every call answered, <span className="text-[var(--au-soft)]">in your language.</span>
            </h2>
            <ul className="au-points au-rise au-d2 mt-5 space-y-2.5">
              {POINTS.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[14.5px] text-[var(--au-muted)]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--au-ink)] text-white">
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
