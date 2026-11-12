"use client"

import { useState } from "react"
import { Check, ChevronDown, Copy, LifeBuoy, Mail, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { SUPPORT_EMAIL, supportMailto } from "@/lib/support"

const ANSWERS: { q: string; a: string }[] = [
  { q: "How long does a pack last?", a: "30 days from the day you pay. Paying for the same pack again before it ends adds 30 more days." },
  { q: "Does it renew by itself?", a: "No. When a pack ends, pay for it again to keep going. Nothing is charged without you." },
  { q: "Where is my GST invoice?", a: "Under Invoices, as soon as a payment goes through. Open it any time." },
]

/** Help for billing questions: the AI assistant, a person by email, and the three questions people ask most. */
export function SupportCard() {
  const openAssistant = useAssistantDrawerStore((s) => s.openDrawer)
  const workspace = useAuthStore((s) => s.currentTenant)
  const [copied, setCopied] = useState(false)

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      toast.success("Email address copied")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error("Could not copy. The address is shown above the button.")
    }
  }

  return (
    <aside className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]" aria-labelledby="support-heading">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/12 text-primary" aria-hidden>
          <LifeBuoy className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </span>
        <div>
          <h2 id="support-heading" className="text-[15px] font-semibold tracking-[-0.01em]">Need help?</h2>
          <p className="text-[12.5px] text-muted-foreground">Questions about a payment or invoice.</p>
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full justify-start gap-2.5"
          onClick={() => openAssistant("I have a question about billing, packs, payments or my invoice. Please help me.")}
        >
          <Sparkles className="h-4 w-4 text-primary" /> Ask the AI assistant
        </Button>

        {SUPPORT_EMAIL ? (
          <div className="rounded-xl border border-border p-3">
            <p className="flex items-center gap-2 text-[13px] font-medium">
              <Mail className="h-4 w-4 text-muted-foreground" aria-hidden /> Email our team
            </p>
            <p className="mt-1 break-all text-[13px] text-muted-foreground">{SUPPORT_EMAIL}</p>
            <div className="mt-2.5 flex gap-2">
              <Button asChild size="sm" className="flex-1">
                <a
                  href={supportMailto(
                    `Billing help${workspace?.name ? ` - ${workspace.name}` : ""}`,
                    `Hello,\n\nI need help with billing.\n\nWorkspace: ${workspace?.name ?? ""}${workspace?.slug ? ` (${workspace.slug})` : ""}\n\nMy question:\n`,
                  )}
                >
                  Write an email
                </a>
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={copyEmail} aria-label="Copy the support email address">
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <h3 className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Quick answers</h3>
        <ul className="divide-y divide-border">
          {ANSWERS.map((item) => (
            <li key={item.q}>
              <details className="group py-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-medium [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
