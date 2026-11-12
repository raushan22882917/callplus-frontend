"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { apiDraftCampaignEmail } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"

const IDEAS = [
  "Remind customers their appointment is tomorrow and ask them to reply if they need to move it",
  "A short thank-you after a visit, and invite them to book again",
  "Tell tagged customers about this month's offer, without inventing a price",
]

export function EmailDraftButton({
  subject,
  body,
  onApply,
}: {
  subject: string
  body: string
  onApply: (subject: string, body: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [instruction, setInstruction] = useState("")
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null)

  const write = useMutation({
    mutationFn: () =>
      apiDraftCampaignEmail({
        instruction,
        current_subject: subject,
        current_body: body,
      }),
    onSuccess: (result) => setDraft(result),
    onError: (err: ApiErrorLike) => {
      toast.error("Could not write the email", { description: getApiErrorMessage(err, "Please try again.") })
    },
  })

  const close = () => {
    setOpen(false)
    setInstruction("")
    setDraft(null)
    write.reset()
  }

  return (
    <>
      <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setOpen(true)}>
        <Sparkles className="h-3.5 w-3.5" />
        Write with AI
      </Button>
      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Write the email</DialogTitle>
            <DialogDescription>
              Describe it in a sentence. The AI fills the subject and message, and keeps {"{{name}}"} where a person&apos;s name belongs. You can edit it before sending.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="Example: remind everyone their service is due next week"
              rows={3}
            />
            <div className="flex flex-wrap gap-1.5">
              {IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  className="rounded-full border border-stone-200 px-2 py-0.5 text-left text-[11px] text-stone-600 hover:border-emerald-600"
                  onClick={() => setInstruction(idea)}
                >
                  {idea}
                </button>
              ))}
            </div>
            {draft && (
              <div className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-[13px]">
                <p className="font-medium text-stone-900">{draft.subject}</p>
                <p className="mt-1 whitespace-pre-wrap text-stone-700">{draft.body}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            {draft ? (
              <Button
                type="button"
                onClick={() => {
                  onApply(draft.subject, draft.body)
                  close()
                }}
              >
                Use this email
              </Button>
            ) : (
              <Button type="button" disabled={write.isPending || !instruction.trim()} onClick={() => write.mutate()}>
                {write.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Write
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
