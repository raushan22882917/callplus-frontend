"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Sparkles } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiAiWrite, type AiWriteKind } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import { cn } from "@/lib/utils"

/** One-tap rewrites, shown when there is already some text to work on. */
export const REWRITES: { label: string; instruction: string }[] = [
  { label: "Improve it", instruction: "Improve it: clearer, friendlier, and fix any mistakes. Keep the meaning and the facts." },
  { label: "Make it shorter", instruction: "Make it shorter. Keep the important facts." },
  { label: "Friendlier", instruction: "Make it warmer and friendlier, without getting longer." },
  { label: "More formal", instruction: "Make it more formal and professional." },
  { label: "Fix spelling", instruction: "Fix spelling and grammar only. Change nothing else." },
  { label: "In Hindi", instruction: "Translate it into natural spoken Hindi (Devanagari). Keep names, numbers and placeholders." },
  { label: "In Hinglish", instruction: "Rewrite it in natural Hinglish (Hindi in Roman letters), the way people talk." },
  { label: "In English", instruction: "Translate it into simple English. Keep names, numbers and placeholders." },
]

const HINT: Record<AiWriteKind, string> = {
  agent_instructions: "Say what the business is and what the agent should help with. Example: a salon in Jaipur, bookings and prices.",
  greeting: "Say who is answering. Example: friendly opening for Apna Salon.",
  reply: "Say what the reply should do. Example: apologise for the delay and offer a callback today.",
  message: "Say what the message is for. Example: remind about tomorrow's 5pm appointment.",
  whatsapp_template: "Say what the template is for. Example: booking confirmation with name, service, date and time.",
  note: "Say what to write down. Example: summarise this call for the team.",
  knowledge: "Paste your rough notes in the box first, then press Write to tidy them into an article.",
  generic: "Say what you want written.",
}

interface Props {
  kind: AiWriteKind
  /** The text now in the box. */
  value: string
  /** Called with the new text when the person chooses "Use this". */
  onApply: (text: string) => void
  /** Facts the AI may use, such as the shop name or the customer's message. */
  context?: Record<string, string>
  label?: string
  className?: string
}

/**
 * "Write with AI" for any text box: draft from a few words, or rewrite what is there. The person always
 * sees the result first and decides whether to use it; nothing is saved by this button.
 */
export function AiWrite({ kind, value, onApply, context, label = "Write with AI", className }: Props) {
  const [open, setOpen] = useState(false)
  const [instruction, setInstruction] = useState("")
  const [result, setResult] = useState("")
  const hasText = value.trim().length > 0
  const hasFacts = Object.values(context ?? {}).some((v) => v.trim().length > 0)

  const write = useMutation({
    mutationFn: (text: string) => apiAiWrite({ kind, instruction: text, current_text: value, context }),
    onSuccess: (r) => setResult(r.text),
  })

  const run = (text: string) => {
    setResult("")
    write.mutate(text)
  }

  const close = () => {
    setOpen(false)
    setInstruction("")
    setResult("")
    write.reset()
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)} className={cn("h-7 gap-1 px-2.5 text-xs", className)}>
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        {label}
      </Button>

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Write with AI</DialogTitle>
            <DialogDescription>
              {hasText ? "Choose a quick change, or tell the AI what you want. You review the result before anything changes." : HINT[kind]}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {hasText ? (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick changes">
                {REWRITES.map((r) => (
                  <Button key={r.label} type="button" variant="outline" size="sm" disabled={write.isPending} onClick={() => run(r.instruction)}>
                    {r.label}
                  </Button>
                ))}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="ai-write-ask" className="text-xs font-medium text-stone-600">
                {hasText ? "Or tell the AI what to change" : "What should it write?"}
              </label>
              <textarea
                id="ai-write-ask"
                rows={3}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder={hasText ? "e.g. add our opening hours" : HINT[kind]}
                className="w-full rounded-xl border border-input bg-card p-2.5 text-[13px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-800/50"
              />
              <Button type="button" size="sm" disabled={write.isPending || (!hasText && !instruction.trim() && !hasFacts)} onClick={() => run(instruction)}>
                {write.isPending ? (
                  <>
                    <Spinner className="h-3.5 w-3.5 animate-spin" /> Writing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" /> {result ? "Write again" : "Write"}
                  </>
                )}
              </Button>
            </div>

            {write.isError ? (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-800">
                {getApiErrorMessage(write.error, "The AI couldn't write that. Please try again.")}
              </p>
            ) : null}

            {result ? (
              <div className="space-y-1.5">
                <label htmlFor="ai-write-result" className="text-xs font-medium text-stone-600">
                  Here is what the AI wrote. You can edit it first.
                </label>
                <textarea
                  id="ai-write-result"
                  rows={Math.min(12, Math.max(4, result.split("\n").length + 2))}
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card p-2.5 text-[13px] leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-800/50"
                />
              </div>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!result.trim()}
              onClick={() => {
                onApply(result.trim())
                close()
              }}
            >
              Use this
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
