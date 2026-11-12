"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { apiDraftCampaignSms } from "@/lib/api/endpoints"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"

const IDEAS = [
  "Remind customers their appointment is tomorrow and ask them to reply if they need to move it",
  "A short thank-you after a visit, and invite them to book again",
]

/** Asks the AI for the text of one SMS. Nothing is saved until the person uses the draft. */
export function SmsDraftButton({ body, onApply }: { body: string; onApply: (body: string) => void }) {
  const [open, setOpen] = useState(false)
  const [instruction, setInstruction] = useState("")
  const [draft, setDraft] = useState<string | null>(null)

  const write = useMutation({
    mutationFn: () => apiDraftCampaignSms({ instruction, current_body: body }),
    onSuccess: (result) => setDraft(result.body),
    onError: (err: ApiErrorLike) => toast.error("Could not write the message", { description: getApiErrorMessage(err, "Please try again.") }),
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
            <DialogTitle>Write the SMS</DialogTitle>
            <DialogDescription>
              Describe it in a sentence. The AI keeps it short and uses {"{{first_name}}"} where a name belongs. You can edit it before sending.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="What should the message say?"
              aria-label="What the SMS should say"
            />
            <div className="flex flex-wrap gap-1.5">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" onClick={() => setInstruction(idea)} className="rounded-full border border-border bg-background px-2 py-1 text-left text-[11px] text-stone-700 hover:border-primary">
                  {idea}
                </button>
              ))}
            </div>
            {draft ? (
              <div className="rounded-md border border-border bg-background px-3 py-2 text-[13px]" data-testid="sms-draft">
                <p className="whitespace-pre-wrap">{draft}</p>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            <Button type="button" variant="outline" disabled={write.isPending || (!instruction.trim() && !body.trim())} onClick={() => write.mutate()}>
              {write.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              {draft ? "Write again" : "Write it"}
            </Button>
            {draft ? (
              <Button type="button" onClick={() => { onApply(draft); close() }}>Use this</Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
