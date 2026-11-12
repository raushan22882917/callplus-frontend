"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ExternalLink, KeyRound, Lightbulb, ListChecks } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { guideFor, type HelpStep } from "@/lib/help-guides"

function StepLink({ link }: { link: NonNullable<HelpStep["link"]> }) {
  const external = link.href.startsWith("http")
  const cls = "ml-1 inline-flex items-center gap-1 font-medium text-[var(--link)] underline-offset-2 hover:underline"
  return external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
      {link.label} <ExternalLink className="h-3 w-3" />
    </a>
  ) : (
    <Link href={link.href} className={cls}>{link.label}</Link>
  )
}

/** “Help” button in the header; opens the guide for whichever page the person is on. */
export function HelpGuideButton() {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)
  const guide = guideFor(pathname)
  if (!guide) return null

  return (
    <>
      <Button variant="outline" size="sm" className="h-8" onClick={() => setOpen(true)} title="How this page works and how to connect it">
        Help
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          overlayClassName="bg-black/35 backdrop-blur-none"
          className="flex w-full max-w-[400px] flex-col gap-0 overflow-y-auto border-l border-border bg-background p-0 shadow-[-16px_0_40px_rgba(0,0,0,0.35)] sm:max-w-[400px] md:max-w-[400px] lg:max-w-[400px] xl:max-w-[400px]"
        >
          <SheetHeader className="space-y-1.5 border-b border-border px-5 py-5 pr-12 text-left">
            <SheetTitle className="text-[17px] tracking-[-0.02em]">{guide.title}</SheetTitle>
            <SheetDescription className="text-[13px] leading-relaxed">{guide.about}</SheetDescription>
          </SheetHeader>

          <div className="space-y-6 px-5 py-5">
            {guide.steps?.length ? (
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold"><ListChecks className="h-4 w-4 text-[var(--link)]" /> How to set it up</h3>
                <ol className="space-y-2.5">
                  {guide.steps.map((s, i) => (
                    <li key={i} className="flex gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] leading-relaxed text-stone-600">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#2b84ff]/15 text-[11px] font-semibold text-[var(--link)]">{i + 1}</span>
                      <span>
                        {s.text}
                        {s.link ? <StepLink link={s.link} /> : null}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {guide.credentials?.length ? (
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold"><KeyRound className="h-4 w-4 text-[var(--link)]" /> What you need and where to get it</h3>
                <ul className="space-y-2.5">
                  {guide.credentials.map((c) => (
                    <li key={c.name} className="rounded-lg border border-border bg-card px-3 py-2.5 text-[13px]">
                      <p className="font-medium text-foreground">{c.name}</p>
                      <p className="mt-0.5 leading-relaxed text-stone-500">{c.where}</p>
                      {c.link ? <StepLink link={c.link} /> : null}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[12px] leading-relaxed text-stone-500">Your keys are stored encrypted and used only for your workspace. Never share them in chat or email.</p>
              </section>
            ) : null}

            {guide.tips?.length ? (
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold"><Lightbulb className="h-4 w-4 text-[var(--link)]" /> Good to know</h3>
                <ul className="space-y-2">
                  {guide.tips.map((t, i) => (
                    <li key={i} className="rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] leading-relaxed text-stone-600">{t}</li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
