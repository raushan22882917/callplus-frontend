"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { EmailAssistant } from "@/components/email/email-assistant"
import { apiCreateEmailTemplate, apiUpdateEmailTemplate } from "@/lib/api/email-studio"
import type { EmailTemplate } from "@/lib/api/email-studio"
import { getApiErrorMessage } from "@/lib/api/client"
import { blanksLeft, previewText } from "@/lib/email-starters"

export interface TemplateDraft {
  id?: string
  name: string
  subject: string
  body: string
}

function EditorForm({ draft, onDone }: { draft: TemplateDraft; onDone: () => void }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [name, setName] = React.useState(draft.name)
  const [subject, setSubject] = React.useState(draft.subject)
  const [body, setBody] = React.useState(draft.body)
  const [error, setError] = React.useState("")
  const blanks = blanksLeft(`${subject}\n${body}`)

  const save = useMutation({
    mutationFn: (): Promise<EmailTemplate> => {
      const data = { name: name.trim(), subject: subject.trim(), body: body.trim() }
      return draft.id ? apiUpdateEmailTemplate(draft.id, data) : apiCreateEmailTemplate(data)
    },
    onError: (err) => setError(getApiErrorMessage(err, "Could not save the template.")),
  })

  const submit = async (thenUse: boolean) => {
    setError("")
    try {
      const saved = await save.mutateAsync()
      await queryClient.invalidateQueries({ queryKey: ["email-templates"] })
      toast.success(draft.id ? "Template updated" : "Template saved")
      onDone()
      if (thenUse) router.push(`/campaigns?channel=email&template=${saved.id}`)
    } catch {
      /* the message is already shown */
    }
  }

  return (
    <form
      className="grid min-h-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]"
      onSubmit={(event) => {
        event.preventDefault()
        void submit(false)
      }}
    >
      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="tpl-name">Name</Label>
          <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required placeholder="e.g. Appointment reminder" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tpl-subject">Subject</Label>
          <Input id="tpl-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tpl-body">Message</Label>
          <Textarea id="tpl-body" value={body} onChange={(e) => setBody(e.target.value)} rows={10} required className="min-h-52 resize-y" />
          <p className="text-[12px] text-muted-foreground">
            {"{{first_name}}"} and {"{{name}}"} are filled in for each person, {"{{email}}"} and {"{{phone}}"} too.
          </p>
        </div>
        {blanks.length > 0 && (
          <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-[13px] text-amber-900 dark:text-amber-200">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>Fill in {blanks.join(", ")} before you send this. You can save it now and finish later.</span>
          </p>
        )}
        {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" disabled={save.isPending || !name.trim() || !subject.trim() || !body.trim()}>
            {save.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
            {draft.id ? "Save changes" : "Save template"}
          </Button>
          <Button type="button" variant="outline" disabled={save.isPending || !name.trim() || !subject.trim() || !body.trim()} onClick={() => void submit(true)}>
            Save and start a campaign
          </Button>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <section className="rounded-2xl border border-border bg-background p-4" aria-label="Preview">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">What Priya Sharma sees</p>
          <p className="mt-2 text-[14px] font-medium text-foreground">{previewText(subject) || "No subject yet"}</p>
          <p className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap text-[13px] leading-relaxed text-foreground">{previewText(body) || "No message yet"}</p>
        </section>
        <EmailAssistant subject={subject} body={body} onSubject={setSubject} />
      </div>
    </form>
  )
}

/** Create or edit one template. The form is rebuilt each time it opens so it never shows the last one's text. */
export function TemplateEditor({ draft, onClose }: { draft: TemplateDraft | null; onClose: () => void }) {
  return (
    <Dialog open={draft !== null} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{draft?.id ? "Edit template" : "New template"}</DialogTitle>
          <DialogDescription>Write it once, check it, and start campaigns from it.</DialogDescription>
        </DialogHeader>
        {draft && <EditorForm key={draft.id ?? `${draft.name}|${draft.subject}`} draft={draft} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  )
}
