"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Panel } from "@/components/insights/bits"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiUpdatePostCallSettings } from "@/lib/api/post-call"
import type { PostCallSettings } from "@/lib/types/api"
import { SMS_LIMIT, fillTemplate, previewSms, smsSegments } from "./preview"
import { AiWrite } from "@/components/ai/ai-write";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function Row({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 flex-1 space-y-0.5">
        <Label htmlFor={id} className="text-sm">{label}</Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} className="shrink-0" checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  )
}

export function PostCallForm({ initial, business, canEdit }: { initial: PostCallSettings; business?: string; canEdit: boolean }) {
  const qc = useQueryClient()
  const [form, setForm] = useState<PostCallSettings>(initial)
  const [staff, setStaff] = useState(initial.staff_emails.join(", "))
  const [seconds, setSeconds] = useState(String(initial.min_call_seconds))
  const secondsValue = seconds.trim() === "" ? NaN : Number(seconds)
  const set = <K extends keyof PostCallSettings>(key: K, value: PostCallSettings[K]) => setForm((f) => ({ ...f, [key]: value }))

  const staffList = staff.split(/[,\s]+/).filter(Boolean)
  const errors = {
    sms: form.customer_sms && (form.sms_message.trim().length < 5 || form.sms_message.length > SMS_LIMIT) ? `Write 5 to ${SMS_LIMIT} characters.` : null,
    subject: form.customer_email && form.email_subject.trim().length < 3 ? "The subject needs at least 3 characters." : null,
    staff: form.staff_email && staffList.length === 0 ? "Add at least one address." : staffList.length > 5 ? "Use at most 5 addresses." : staffList.find((e) => !EMAIL.test(e)) ? "One of these isn't a valid email." : null,
    seconds: !Number.isInteger(secondsValue) || secondsValue < 0 || secondsValue > 3600 ? "Enter whole seconds, 0 to 3600." : null,
  }
  const invalid = Object.values(errors).some(Boolean)
  const smsPreview = previewSms(form.sms_message, form.include_summary, business)
  const emailSubject = fillTemplate(form.email_subject, { business, summary: "" })

  const save = useMutation({
    mutationFn: () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { whatsapp_connected, whatsapp_template, whatsapp_template_status, ...settings } = form
      return apiUpdatePostCallSettings({ ...settings, staff_emails: staffList, min_call_seconds: secondsValue })
    },
    onSuccess: () => {
      toast.success("Call follow-ups saved")
      qc.invalidateQueries({ queryKey: ["post-call-settings"] })
    },
    onError: (e) => toast.error("Couldn't save", { description: getApiErrorMessage(e, "Try again") }),
  })

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalid) save.mutate()
      }}
    >
      <Panel title="After each call" description="Send a thank-you to the customer and a summary to your team once a call ends.">
        <fieldset disabled={!canEdit} className="space-y-5">
          <Row id="enabled" label="Send messages after calls" hint="Off by default. Nothing is sent after calls that were short or unanswered." checked={form.enabled} onChange={(v) => set("enabled", v)} />
          <div className="space-y-1.5">
            <Label htmlFor="min-seconds" className="text-sm">Skip calls shorter than (seconds)</Label>
            <Input id="min-seconds" inputMode="numeric" value={seconds} onChange={(e) => setSeconds(e.target.value)} className="max-w-[10rem] tabular-nums" aria-invalid={Boolean(errors.seconds)} />
            {errors.seconds && <p role="alert" className="text-xs text-destructive">{errors.seconds}</p>}
          </div>
        </fieldset>
      </Panel>

      <Panel title="To the customer" description="Sent about a minute after the call, once the summary is ready.">
        <fieldset disabled={!canEdit} className="space-y-5">
          <Row id="include-summary" label="Include the call summary" hint="The AI's one-line recap of what was agreed." checked={form.include_summary} onChange={(v) => set("include_summary", v)} />

          <div className="space-y-3 rounded-lg border p-3">
            <Row id="customer-sms" label="Text message (SMS)" hint="Billed per 160 characters at your plan's rate, and counted toward your monthly budget. Needs the SMS channel set up." checked={form.customer_sms} onChange={(v) => set("customer_sms", v)} />
            {form.customer_sms && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2"><Label htmlFor="sms-message" className="text-xs">Message</Label><AiWrite kind="message" value={form.sms_message} onApply={(t) => set("sms_message", t)} context={{ Purpose: "Text message sent to a customer after a call. Use the blanks {business}, {name} and {summary} where they fit." }} /></div>
                <Textarea id="sms-message" rows={3} value={form.sms_message} onChange={(e) => set("sms_message", e.target.value)} aria-invalid={Boolean(errors.sms)} />
                <p className="text-xs text-muted-foreground">
                  Use <code>{"{business}"}</code>, <code>{"{name}"}</code> and <code>{"{summary}"}</code>. {form.sms_message.length}/{SMS_LIMIT} characters.
                </p>
                {errors.sms && <p role="alert" className="text-xs text-destructive">{errors.sms}</p>}
                <div className="rounded-md bg-muted/60 p-3 text-sm" aria-label="SMS preview">
                  <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Preview · {smsSegments(smsPreview)} message{smsSegments(smsPreview) === 1 ? "" : "s"} billed
                  </p>
                  {smsPreview}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <Row
              id="customer-whatsapp"
              label="WhatsApp"
              hint="Same text as the SMS if they messaged you on WhatsApp in the last 24 hours. Otherwise WhatsApp only allows your approved 'After a call' template."
              checked={!!form.customer_whatsapp}
              onChange={(v) => set("customer_whatsapp", v)}
            />
            {form.customer_whatsapp && (
              <p className={initial.whatsapp_connected && initial.whatsapp_template_status === "APPROVED" ? "text-xs text-emerald-700" : "rounded-md bg-amber-50 p-2.5 text-xs text-amber-900"} data-testid="whatsapp-readiness">
                {!initial.whatsapp_connected ? (
                  <>Connect a WhatsApp number first on the <Link href="/whatsapp" className="font-medium underline">WhatsApp page</Link>.</>
                ) : initial.whatsapp_template_status === "APPROVED" ? (
                  <>Ready: new callers get the approved template &quot;{initial.whatsapp_template}&quot;.</>
                ) : initial.whatsapp_template_status ? (
                  <>Your &quot;{initial.whatsapp_template}&quot; template is {initial.whatsapp_template_status.toLowerCase()} at Meta. Until it&apos;s approved, only customers who messaged you in the last 24 hours get a WhatsApp.</>
                ) : (
                  <>Add the ready-made &quot;After a call&quot; template under <Link href="/whatsapp/templates" className="font-medium underline">WhatsApp templates</Link> and send it to Meta. Until it&apos;s approved, only customers who messaged you in the last 24 hours get a WhatsApp.</>
                )}
              </p>
            )}
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <Row id="customer-email" label="Email" hint="Sent only if the customer has an email address on file." checked={form.customer_email} onChange={(v) => set("customer_email", v)} />
            {form.customer_email && (
              <div className="space-y-1.5">
                <Label htmlFor="email-subject" className="text-xs">Subject</Label>
                <Input id="email-subject" value={form.email_subject} onChange={(e) => set("email_subject", e.target.value)} aria-invalid={Boolean(errors.subject)} />
                {errors.subject ? <p role="alert" className="text-xs text-destructive">{errors.subject}</p> : <p className="text-xs text-muted-foreground">Preview: {emailSubject}</p>}
              </div>
            )}
          </div>
        </fieldset>
      </Panel>

      <Panel title="To your team" description="A summary with the customer, length, intent, sentiment and follow-ups.">
        <fieldset disabled={!canEdit} className="space-y-4">
          <Row id="staff-email" label="Email the team after each call" hint="Up to 5 addresses." checked={form.staff_email} onChange={(v) => set("staff_email", v)} />
          {form.staff_email && (
            <div className="space-y-1.5">
              <Label htmlFor="staff-emails" className="text-xs">Send to</Label>
              <Input id="staff-emails" value={staff} onChange={(e) => setStaff(e.target.value)} placeholder="owner@company.com, desk@company.com" aria-invalid={Boolean(errors.staff)} />
              {errors.staff && <p role="alert" className="text-xs text-destructive">{errors.staff}</p>}
            </div>
          )}
        </fieldset>
      </Panel>

      {canEdit ? (
        <div className="flex justify-end">
          <Button type="submit" disabled={invalid || save.isPending}>
            {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Only people who can manage settings can change these.</p>
      )}
    </form>
  )
}
