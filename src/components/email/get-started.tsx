"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Check, Clock3, PenLine, Send, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { apiGetMailbox } from "@/lib/api/mailbox"
import { cn } from "@/lib/utils"

/**
 * What an email workspace shows before its first campaign: three steps in the order they are done, with the
 * one that is next marked, and the shortcut for people who would rather the AI did it.
 */
export function EmailGetStarted({ canManage, onNew }: { canManage: boolean; onNew: () => void }) {
  const mailbox = useQuery({ queryKey: ["email-mailbox"], queryFn: apiGetMailbox })
  const connected = mailbox.data?.status === "connected" && !!mailbox.data.from_email

  const steps = [
    {
      icon: Send,
      title: "Choose where mail is sent from",
      detail: connected ? `Sending as ${mailbox.data?.from_email}.` : "Connect Gmail or your own mail server, above.",
      done: connected,
    },
    {
      icon: PenLine,
      title: "Write it, or let the AI",
      detail: "Describe the email in a sentence. The AI writes it and checks it will land in the inbox.",
      done: false,
    },
    {
      icon: Clock3,
      title: "Send at the best time",
      detail: "Pick everyone with an email address, then take the time your readers are most likely to open it.",
      done: false,
    },
  ]
  const nextIndex = steps.findIndex((step) => !step.done)

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary/[0.09] via-card to-card" aria-label="Get started">
      <div className="px-5 pb-5 pt-6 sm:px-7">
        <p className="text-[12px] font-medium uppercase tracking-wide text-primary">Email campaigns</p>
        <h2 className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-foreground">Send your first email campaign</h2>
        <p className="mt-1.5 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
          Every email carries an unsubscribe link and your business address, opt-outs are skipped for you, and you see who opened and clicked.
        </p>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon
            const next = index === nextIndex
            return (
              <li key={step.title} className={cn("rounded-xl border bg-card p-4", next ? "border-primary shadow-sm" : "border-border")} aria-current={next ? "step" : undefined}>
                <div className="flex items-center justify-between">
                  <span className={cn("grid h-9 w-9 place-items-center rounded-lg", step.done ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-primary/12 text-primary")} aria-hidden>
                    {step.done ? <Check className="h-4 w-4" strokeWidth={2.2} /> : <Icon className="h-4 w-4" strokeWidth={1.8} />}
                  </span>
                  <span className="text-[11.5px] font-medium text-muted-foreground">{step.done ? "Done" : `Step ${index + 1}`}</span>
                </div>
                <p className="mt-3 text-[13.5px] font-medium text-foreground">{step.title}</p>
                <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{step.detail}</p>
              </li>
            )
          })}
        </ol>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {canManage && (
            <Button onClick={onNew} className="gap-1.5">
              <Sparkles className="h-4 w-4" aria-hidden />
              Write my first campaign
            </Button>
          )}
          <Link href="/email/autopilot" className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
            Or let autopilot send one every week <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
          <Link href="/email/templates" className="text-[13px] font-medium text-muted-foreground hover:text-foreground hover:underline">Start from a template</Link>
        </div>
      </div>
    </section>
  )
}
