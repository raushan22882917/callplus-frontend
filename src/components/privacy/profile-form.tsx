"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { apiGetPrivacyProfile, apiUpdatePrivacyProfile, type PrivacyProfileInput } from "@/lib/api/privacy"
import { getApiErrorMessage } from "@/lib/api/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { AiWrite } from "@/components/ai/ai-write";

const EMPTY: PrivacyProfileInput = {
  legal_name: "",
  officer_name: "",
  officer_title: "Grievance Officer",
  officer_email: "",
  officer_phone: "",
  address: "",
  purposes: [],
  retention_summary: "",
  extra_notice: "",
  call_disclosure_enabled: true,
  call_disclosure_text: "",
  request_sla_days: 30,
  email_marketing_requires_consent: false,
}

export function ProfileForm({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ["privacy-profile"], queryFn: apiGetPrivacyProfile })
  const [form, setForm] = useState<PrivacyProfileInput>(EMPTY)
  const [purposes, setPurposes] = useState("")
  useEffect(() => {
    if (!q.data) return
    const { notice_version: _v, notice_lines: _l, public_url: _u, ...rest } = q.data
    setForm({
      ...rest,
      legal_name: rest.legal_name ?? "",
      officer_name: rest.officer_name ?? "",
      officer_email: rest.officer_email ?? "",
      officer_phone: rest.officer_phone ?? "",
      address: rest.address ?? "",
      extra_notice: rest.extra_notice ?? "",
    })
    setPurposes(rest.purposes.join("\n"))
  }, [q.data])

  const set = <K extends keyof PrivacyProfileInput>(key: K, value: PrivacyProfileInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))
  const list = purposes.split("\n").map((p) => p.trim()).filter(Boolean)
  const blankToNull = (v: string | null) => (v && v.trim() ? v.trim() : null)

  const save = useMutation({
    mutationFn: () =>
      apiUpdatePrivacyProfile({
        ...form,
        legal_name: blankToNull(form.legal_name),
        officer_name: blankToNull(form.officer_name),
        officer_email: blankToNull(form.officer_email),
        officer_phone: blankToNull(form.officer_phone),
        address: blankToNull(form.address),
        extra_notice: blankToNull(form.extra_notice),
        purposes: list,
      }),
    onSuccess: (saved) => {
      qc.setQueryData(["privacy-profile"], saved)
      qc.invalidateQueries({ queryKey: ["privacy-checklist"] })
      toast.success("Privacy details saved")
    },
    onError: (e) => toast.error("Couldn't save", { description: getApiErrorMessage(e) }),
  })

  const valid = list.length > 0 && form.retention_summary.trim().length >= 10 && form.call_disclosure_text.trim().length >= 10

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Privacy notice and officer</CardTitle>
        <CardDescription>
          This is what people read in your chat widget and on your public privacy page, and who they contact. Changing the
          wording starts a new notice version; earlier consents stay tied to the version they were given under.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {q.isLoading && <Skeleton className="h-64 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {q.data && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pv-legal">Legal name of your business</Label>
                <Input id="pv-legal" value={form.legal_name ?? ""} onChange={(e) => set("legal_name", e.target.value)} disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-addr">Registered address</Label>
                <Input id="pv-addr" value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-oname">Grievance officer name</Label>
                <Input id="pv-oname" value={form.officer_name ?? ""} onChange={(e) => set("officer_name", e.target.value)} disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-otitle">Title</Label>
                <Input id="pv-otitle" value={form.officer_title} onChange={(e) => set("officer_title", e.target.value)} disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-oemail">Officer email</Label>
                <Input id="pv-oemail" type="email" value={form.officer_email ?? ""} onChange={(e) => set("officer_email", e.target.value)} disabled={!canEdit} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-ophone">Officer phone</Label>
                <Input id="pv-ophone" value={form.officer_phone ?? ""} onChange={(e) => set("officer_phone", e.target.value)} disabled={!canEdit} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2"><Label htmlFor="pv-purposes">Why you collect personal data (one reason per line)</Label>{canEdit ? <AiWrite kind="generic" value={purposes} onApply={setPurposes} context={{ Purpose: "Plain-language reasons a small Indian business collects customer data, one per line, for a privacy notice", Business: form.legal_name ?? "" }} /> : null}</div>
              <Textarea id="pv-purposes" rows={4} value={purposes} onChange={(e) => setPurposes(e.target.value)} disabled={!canEdit} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pv-ret">How long you keep it</Label>
              <Textarea id="pv-ret" rows={2} value={form.retention_summary} onChange={(e) => set("retention_summary", e.target.value)} disabled={!canEdit} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pv-extra">Anything else people should know (optional)</Label>
              <Textarea id="pv-extra" rows={2} value={form.extra_notice ?? ""} onChange={(e) => set("extra_notice", e.target.value)} disabled={!canEdit} />
            </div>
            <div className="space-y-3 rounded-md border p-3">
              <div className="flex items-center gap-3">
                <Switch id="pv-disc" checked={form.call_disclosure_enabled} onCheckedChange={(v) => set("call_disclosure_enabled", v)} disabled={!canEdit} aria-label="Tell callers" />
                <Label htmlFor="pv-disc">Tell callers they are speaking to an AI (and that calls may be recorded)</Label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pv-disctext">What the caller hears first</Label>
                <Input id="pv-disctext" value={form.call_disclosure_text} onChange={(e) => set("call_disclosure_text", e.target.value)} disabled={!canEdit || !form.call_disclosure_enabled} maxLength={300} />
              </div>
            </div>
            <div className="max-w-xs space-y-1.5">
              <Label htmlFor="pv-sla">Answer privacy requests within (days)</Label>
              <Input id="pv-sla" type="number" min={1} max={90} value={form.request_sla_days} onChange={(e) => set("request_sla_days", Math.min(90, Math.max(1, parseInt(e.target.value, 10) || 1)))} disabled={!canEdit} />
              <p className="text-xs text-muted-foreground">The Rules allow up to 90 days to answer a complaint; a shorter promise builds trust.</p>
            </div>
            <div className="space-y-1 rounded-md border p-3">
              <div className="flex items-center gap-3">
                <Switch id="pv-mail-consent" checked={form.email_marketing_requires_consent} onCheckedChange={(v) => set("email_marketing_requires_consent", v)} disabled={!canEdit} aria-label="Marketing email only with consent" />
                <Label htmlFor="pv-mail-consent">Send marketing email only to people who agreed to it</Label>
              </div>
              <p className="text-xs text-muted-foreground">
                Your legal name and registered address are printed at the bottom of every marketing email, so add them before you send a campaign.
                Record who agreed under Email, Opt-outs and consent.
              </p>
            </div>
            {canEdit && (
              <Button onClick={() => save.mutate()} disabled={!valid || save.isPending}>
                {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
                Save privacy details
              </Button>
            )}
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
                What visitors see (notice version {q.data.notice_version})
              </p>
              {q.data.notice_lines.map((line) => (
                <p key={line} className="mb-1 text-xs text-muted-foreground">{line}</p>
              ))}
              <p className="mt-2 text-xs">
                Public page:{" "}
                <a href={q.data.public_url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline">
                  {q.data.public_url}
                </a>
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
