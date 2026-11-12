"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { apiGetCsatSettings, apiGetCsatSummary, apiListCsatSurveys, apiUpdateCsatSettings } from "@/lib/api/csat"
import { getApiErrorMessage } from "@/lib/api/client"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { CsatChannel, CsatSettings, CsatSurvey } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"
import { Panel, QueryState, Stat, pct } from "./bits"

const RATING_COLORS: Record<string, string> = {
  "1": "bg-red-500",
  "2": "bg-orange-500",
  "3": "bg-amber-400",
  "4": "bg-lime-500",
  "5": "bg-emerald-500",
}

const STATUS_VARIANT: Record<CsatSurvey["status"], "success" | "warning" | "destructive" | "secondary"> = {
  answered: "success",
  sent: "secondary",
  pending: "secondary",
  expired: "warning",
  failed: "destructive",
}

function Distribution({ distribution }: { distribution: Record<string, number> }) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  return (
    <div className="space-y-2">
      {["5", "4", "3", "2", "1"].map((rating) => {
        const count = distribution[rating] ?? 0
        return (
          <div key={rating} className="flex items-center gap-3 text-xs">
            <span className="w-3 tabular-nums">{rating}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className={`h-full ${RATING_COLORS[rating]}`} style={{ width: total ? `${(count / total) * 100}%` : "0%" }} />
            </div>
            <span className="w-8 text-right tabular-nums text-muted-foreground">{count}</span>
          </div>
        )
      })}
    </div>
  )
}

function SettingsForm({ initial }: { initial: CsatSettings }) {
  const qc = useQueryClient()
  const canEdit = useAuthStore((s) => s.hasPermission("settings.manage"))
  const [f, setF] = useState<CsatSettings>(initial)
  const save = useMutation({
    mutationFn: apiUpdateCsatSettings,
    onSuccess: () => {
      toast.success("Survey settings saved")
      qc.invalidateQueries({ queryKey: ["csat"] })
    },
    onError: (err) => toast.error("Couldn't save", { description: getApiErrorMessage(err) }),
  })
  const num = (v: string, min: number) => Math.max(min, Math.floor(Number(v) || 0))

  return (
    <div className="grid gap-4">
      <label className="flex items-center justify-between gap-4 rounded-lg border p-3 text-sm">
        <span>
          <span className="font-medium">Send a satisfaction survey</span>
          <span className="block text-xs text-muted-foreground">After a call ends or a ticket is resolved. Customers reply with 1 to 5 on WhatsApp or SMS.</span>
        </span>
        <Switch checked={f.enabled} disabled={!canEdit} onCheckedChange={(v) => setF({ ...f, enabled: v })} aria-label="Enable surveys" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          After calls
          <Switch checked={f.after_calls} disabled={!canEdit} onCheckedChange={(v) => setF({ ...f, after_calls: v })} aria-label="Survey after calls" />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          After resolved tickets
          <Switch checked={f.after_tickets} disabled={!canEdit} onCheckedChange={(v) => setF({ ...f, after_tickets: v })} aria-label="Survey after tickets" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label>Channel</Label>
          <Select value={f.channel} disabled={!canEdit} onValueChange={(v) => setF({ ...f, channel: v as CsatChannel })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Automatic (WhatsApp, else SMS)</SelectItem>
              <SelectItem value="whatsapp">WhatsApp only</SelectItem>
              <SelectItem value="sms">SMS only</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="csat-delay">Send after (minutes)</Label>
          <Input id="csat-delay" type="number" min={0} disabled={!canEdit} value={f.delay_minutes} onChange={(e) => setF({ ...f, delay_minutes: num(e.target.value, 0) })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="csat-min">Shortest call surveyed (s)</Label>
          <Input id="csat-min" type="number" min={0} disabled={!canEdit} value={f.min_call_seconds} onChange={(e) => setF({ ...f, min_call_seconds: num(e.target.value, 0) })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="csat-cool">Ask each customer at most once per (hours)</Label>
          <Input id="csat-cool" type="number" min={0} disabled={!canEdit} value={f.cooldown_hours} onChange={(e) => setF({ ...f, cooldown_hours: num(e.target.value, 0) })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="csat-exp">Stop waiting for a reply after (hours)</Label>
          <Input id="csat-exp" type="number" min={1} disabled={!canEdit} value={f.expire_hours} onChange={(e) => setF({ ...f, expire_hours: num(e.target.value, 1) })} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="csat-low">Open a ticket at or below (0 = never)</Label>
          <Input id="csat-low" type="number" min={0} max={4} disabled={!canEdit} value={f.low_score_ticket_threshold} onChange={(e) => setF({ ...f, low_score_ticket_threshold: Math.min(4, num(e.target.value, 0)) })} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="csat-q">Question</Label>
        <Textarea id="csat-q" rows={3} maxLength={600} disabled={!canEdit} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} />
        <p className="text-xs text-muted-foreground">Write it in your customers&apos; language and keep the &quot;reply with 1 to 5&quot; instruction.</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="csat-ty">Thank-you message</Label>
        <Input id="csat-ty" maxLength={300} disabled={!canEdit} value={f.thank_you} onChange={(e) => setF({ ...f, thank_you: e.target.value })} />
      </div>
      {canEdit && (
        <div>
          <Button onClick={() => save.mutate(f)} disabled={save.isPending || f.question.trim().length < 5 || !f.thank_you.trim()}>
            {save.isPending && <Spinner className="mr-1.5 h-4 w-4 animate-spin" />}
            Save settings
          </Button>
        </div>
      )}
    </div>
  )
}

export function CsatTab() {
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const [days, setDays] = useState("30")
  const settings = useQuery({ queryKey: ["csat", "settings", tenantId], queryFn: apiGetCsatSettings, enabled: !!tenantId })
  const summary = useQuery({ queryKey: ["csat", "summary", tenantId, days], queryFn: () => apiGetCsatSummary(Number(days)), enabled: !!tenantId })
  const surveys = useQuery({ queryKey: ["csat", "surveys", tenantId], queryFn: () => apiListCsatSurveys({ limit: 25 }), enabled: !!tenantId })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">How satisfied customers say they are, collected by WhatsApp or SMS after a call or ticket.</p>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <QueryState query={summary} emptyText="No data yet.">
        {(s) => (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="CSAT score" value={s.csat_percent == null ? "-" : `${s.csat_percent}%`} hint="Share of 4 and 5 ratings" />
              <Stat label="Average rating" value={s.average_rating ?? "-"} hint="Out of 5" />
              <Stat label="Responses" value={s.responses} hint={`${s.surveys_sent} surveys delivered`} />
              <Stat label="Response rate" value={pct(s.response_rate)} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Ratings" description="How many customers gave each score.">
                <Distribution distribution={s.distribution} />
              </Panel>
              <Panel title="Calls vs tickets" description="Average rating by what was surveyed.">
                {Object.keys(s.by_source).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No responses in this period yet.</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {Object.entries(s.by_source).map(([source, v]) => (
                      <li key={source} className="flex items-center justify-between">
                        <span className="capitalize">{source}s</span>
                        <span className="tabular-nums">
                          {v.average_rating} <span className="text-xs text-muted-foreground">from {v.responses}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>
        )}
      </QueryState>

      <Panel title="Survey settings" description="Switched off until you turn it on. Applies to the whole business.">
        <QueryState query={settings} emptyText="Settings unavailable.">{(s) => <SettingsForm key={JSON.stringify(s)} initial={s} />}</QueryState>
      </Panel>

      <Panel title="Recent surveys">
        <QueryState query={surveys} isEmpty={(d) => d.length === 0} emptyText="No surveys yet. Turn surveys on and finish a call to see the first one.">
          {(rows) => (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>After</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Comment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(r.answered_at ?? r.sent_at ?? r.send_at)}</TableCell>
                    <TableCell className="capitalize">{r.source_type}</TableCell>
                    <TableCell className="capitalize">{r.channel ?? "-"}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[r.status]} title={r.error ?? undefined}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{r.rating ?? "-"}</TableCell>
                    <TableCell className="max-w-xs truncate">{r.comment ?? ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </QueryState>
      </Panel>
    </div>
  )
}
