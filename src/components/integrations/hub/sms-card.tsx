"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ExternalLink, MessageSquareText } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { IntegrationCard } from "@/components/integrations/hub/integration-card"
import { apiSaveSmsSetup, apiSendTestSms, type SmsSetup } from "@/lib/api/sms"
import { getApiErrorMessage } from "@/lib/api/client"
import type { HubStatus } from "@/lib/integrations-hub"

const isHeader = (sender: string) => sender.trim() !== "" && !/^\+?\d[\d\s-]*$/.test(sender.trim())

/** SMS through Vobiz: pick who texts come from (a number, or an Indian DLT header with its ids), then send yourself a test. */
export function SmsCard({ setup, status, canManage }: { setup?: SmsSetup; status: HubStatus; canManage: boolean }) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [sender, setSender] = useState("")
  const [entityId, setEntityId] = useState("")
  const [headerId, setHeaderId] = useState("")
  const [templateId, setTemplateId] = useState("")
  const [testTo, setTestTo] = useState("")
  const [testText, setTestText] = useState("")
  const hasAccount = !!setup?.account
  const header = isHeader(sender)

  const openForm = () => {
    setSender(setup?.sender ?? setup?.numbers[0] ?? "")
    setEntityId(setup?.dlt_entity_id ?? "")
    setHeaderId(setup?.dlt_header_id ?? "")
    setTemplateId(setup?.dlt_template_id ?? "")
    setOpen(true)
  }
  const save = useMutation({
    mutationFn: () =>
      apiSaveSmsSetup({
        enabled: true,
        sender: sender.trim(),
        dlt_entity_id: entityId.trim() || null,
        dlt_header_id: headerId.trim() || null,
        dlt_template_id: templateId.trim() || null,
      }),
    onSuccess: (data) => {
      qc.setQueryData(["sms-setup"], data)
      qc.invalidateQueries({ queryKey: ["sms-setup"] })
      toast.success("SMS is set up", { description: "Send yourself a test to see it arrive." })
    },
    onError: (e) => toast.error("Could not save", { description: getApiErrorMessage(e) }),
  })
  const test = useMutation({
    mutationFn: () => apiSendTestSms({ to: testTo.trim(), text: testText.trim() || undefined }),
    onSuccess: () => toast.success("Test SMS sent", { description: `It should reach ${testTo.trim()} within a minute.` }),
    onError: (e) => toast.error("Test SMS not sent", { description: getApiErrorMessage(e) }),
  })
  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      apiSaveSmsSetup({
        enabled,
        sender: setup?.sender ?? "",
        dlt_entity_id: setup?.dlt_entity_id,
        dlt_header_id: setup?.dlt_header_id,
        dlt_template_id: setup?.dlt_template_id,
      }),
    onSuccess: (data) => qc.setQueryData(["sms-setup"], data),
    onError: (e) => toast.error("Could not change it", { description: getApiErrorMessage(e) }),
  })

  const ready = sender.trim().length >= 3 && (!header || (entityId.trim() !== "" && templateId.trim() !== ""))
  const saved = !!setup?.sender

  return (
    <>
      <IntegrationCard
        id="sms"
        icon={MessageSquareText}
        tint="bg-sky-100 text-sky-700"
        name="SMS"
        tag={setup?.account === "own" ? "Your Vobiz account" : setup?.account === "platform" ? "Through CallPlus's Vobiz" : "Vobiz"}
        status={status}
        note={setup?.message ?? (setup?.replies ? "Replies come into your inbox, and your AI agent can answer them." : "Texts go out from your sender. Indian DLT headers are one-way.")}
        actions={
          !canManage ? null : !hasAccount ? (
            <Button size="sm" className="text-xs" asChild>
              <a href="#int-vobiz">Connect Vobiz first</a>
            </Button>
          ) : (
            <>
              <Button size="sm" className="text-xs" onClick={openForm}>{saved ? "Change sender" : "Set up SMS"}</Button>
              {saved ? (
                <Button size="sm" variant="ghost" className="text-xs" disabled={toggle.isPending} onClick={() => toggle.mutate(!setup?.enabled)}>
                  {setup?.enabled ? "Turn off" : "Turn on"}
                </Button>
              ) : null}
            </>
          )
        }
      >
        <p>Send appointment reminders, follow-ups and post-call texts by SMS. Uses your Vobiz account, so there is nothing new to sign up for.</p>
        {saved ? (
          <p className="text-[12px] text-stone-700">
            Sending from <span className="font-mono font-medium">{setup?.sender}</span>
            {setup?.sender_is_header ? " (DLT header)" : ""}
            {setup?.enabled ? "" : " · switched off"}
          </p>
        ) : null}
      </IntegrationCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set up SMS</DialogTitle>
            <DialogDescription className="text-xs">
              Choose who your texts come from. For Indian numbers, SMS needs a DLT-registered header and template.{" "}
              <a href="https://www.vobiz.ai/docs/sms/compliance/india-dlt" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--link)] hover:underline">
                About DLT <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4 py-2" onSubmit={(e) => { e.preventDefault(); if (ready) save.mutate() }}>
            <div className="space-y-1.5">
              <Label htmlFor="sms-sender" className="text-xs">Send from *</Label>
              <Input id="sms-sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="+14155550100 or ACMEIN" list="sms-numbers" maxLength={20} required />
              <datalist id="sms-numbers">
                {(setup?.numbers ?? []).map((n) => <option key={n} value={n} />)}
              </datalist>
              <p className="text-[11.5px] text-muted-foreground">A number on your Vobiz account, or your 6-letter DLT header for India.</p>
            </div>
            {header ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sms-entity" className="text-xs">DLT entity ID *</Label>
                  <Input id="sms-entity" value={entityId} onChange={(e) => setEntityId(e.target.value)} inputMode="numeric" className="font-mono text-xs" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sms-header" className="text-xs">Header ID</Label>
                  <Input id="sms-header" value={headerId} onChange={(e) => setHeaderId(e.target.value)} inputMode="numeric" className="font-mono text-xs" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sms-template" className="text-xs">Template ID *</Label>
                  <Input id="sms-template" value={templateId} onChange={(e) => setTemplateId(e.target.value)} inputMode="numeric" className="font-mono text-xs" required />
                </div>
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" className="text-xs" onClick={() => setOpen(false)}>Close</Button>
              <Button type="submit" className="text-xs" disabled={!ready || save.isPending}>
                {save.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Save
              </Button>
            </DialogFooter>
          </form>
          {saved ? (
            <form className="space-y-2 border-t border-border pt-4" onSubmit={(e) => { e.preventDefault(); if (testTo.trim()) test.mutate() }}>
              <Label htmlFor="sms-test-to" className="text-xs">Send yourself a test</Label>
              <div className="flex gap-2">
                <Input id="sms-test-to" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="+91 98xxxxxxx" inputMode="tel" maxLength={20} />
                <Button type="submit" size="sm" variant="outline" className="shrink-0 text-xs" disabled={!testTo.trim() || test.isPending}>
                  {test.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                  Send test
                </Button>
              </div>
              {setup?.sender_is_header ? (
                <Input aria-label="Test message text" value={testText} onChange={(e) => setTestText(e.target.value)} placeholder="Text that matches your DLT template" maxLength={640} />
              ) : null}
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
