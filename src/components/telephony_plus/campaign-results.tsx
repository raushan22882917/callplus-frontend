"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Download } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiDownloadCampaignCsv,
  apiGetCampaignStats,
  apiListOutcomes,
  apiPreviewNext,
  apiSetDisposition,
  apiTelephonyMeta,
} from "@/lib/api/telephony_plus"
import { formatDate } from "@/lib/utils"
import { Field, ListState, NativeSelect, Panel, Stat, primaryBtn } from "./common"

const pct = (n: number) => `${(n * 100).toFixed(1)}%`

export function CampaignStatsPanel({ campaignId }: { campaignId: string }) {
  const stats = useQuery({
    queryKey: ["tp-stats", campaignId],
    queryFn: () => apiGetCampaignStats(campaignId),
    refetchInterval: 15000,
  })
  const outcomes = useQuery({
    queryKey: ["tp-outcomes", campaignId],
    queryFn: () => apiListOutcomes(campaignId),
    refetchInterval: 15000,
  })
  const [downloading, setDownloading] = useState(false)

  const s = stats.data
  const dispositions = Object.entries(s?.dispositions ?? {}).sort((a, b) => b[1] - a[1])
  const maxDisp = Math.max(1, ...dispositions.map(([, n]) => n))

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          className="text-xs"
          disabled={downloading}
          onClick={async () => {
            setDownloading(true)
            try {
              await apiDownloadCampaignCsv(campaignId)
            } catch (err) {
              toast.error("Export failed", { description: getApiErrorMessage(err) })
            } finally {
              setDownloading(false)
            }
          }}
        >
          <Download className="mr-1.5 h-3.5 w-3.5" />
          {downloading ? "Preparing..." : "Export results CSV"}
        </Button>
      </div>

      <ListState isLoading={stats.isLoading} error={stats.error} isEmpty={false} emptyTitle="">
        {s && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Contacts" value={s.total_contacts} hint={`${pct(s.completion_rate)} finished`} />
              <Stat label="Attempts" value={s.attempts} hint={`${s.scheduled_retries} retries/callbacks scheduled`} />
              <Stat label="Answer rate" value={pct(s.answer_rate)} hint={`${s.answered} answered`} />
              <Stat label="Qualified" value={s.qualified} hint={`${pct(s.qualified_rate)} of answered`} />
              <Stat label="Abandon rate" value={pct(s.abandon_rate)} hint="of answered calls" />
              <Stat label="Avg call" value={s.avg_call_seconds === null ? "-" : `${Math.round(s.avg_call_seconds)}s`} />
              <Stat label="Campaign" value={<span className="text-lg capitalize">{s.status}</span>} />
              <Stat
                label="Pending"
                value={s.contacts_by_status["pending"] ?? 0}
                hint={`${s.contacts_by_status["sent"] ?? 0} in flight`}
              />
            </div>

            <Panel className="p-4">
              <h3 className="mb-3 text-sm font-semibold text-stone-900">Dispositions</h3>
              {dispositions.length === 0 ? (
                <p className="text-xs text-stone-500">No outcomes recorded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {dispositions.map(([name, n]) => (
                    <li key={name} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-xs">
                      <span className="capitalize text-stone-600">{name.replace("_", " ")}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-stone-100">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${(n / maxDisp) * 100}%` }} />
                      </span>
                      <span className="text-right font-mono">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </ListState>

      <Panel>
        <div className="border-b border-stone-100 px-4 py-3 text-sm font-semibold">Recent outcomes</div>
        <ListState
          isLoading={outcomes.isLoading}
          error={outcomes.error}
          isEmpty={(outcomes.data ?? []).length === 0}
          emptyTitle="No outcomes yet"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Disposition</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="px-4 py-2.5 font-medium">Notes</th>
                  <th className="px-4 py-2.5 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {(outcomes.data ?? []).map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-2.5">
                      <span className="capitalize">{o.disposition.replace("_", " ")}</span>
                      {o.qualified && <Badge variant="success" className="ml-2">qualified</Badge>}
                    </td>
                    <td className="px-4 py-2.5 text-stone-500">{o.source}</td>
                    <td className="max-w-[16rem] truncate px-4 py-2.5 text-stone-500">{o.notes ?? ""}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-stone-500">{formatDate(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ListState>
      </Panel>
    </div>
  )
}

export function PreviewDialer({ campaignId, canManage }: { campaignId: string; canManage: boolean }) {
  const qc = useQueryClient()
  const meta = useQuery({ queryKey: ["tp-meta"], queryFn: apiTelephonyMeta })
  const next = useQuery({ queryKey: ["tp-preview-next", campaignId], queryFn: () => apiPreviewNext(campaignId) })

  const [disposition, setDisposition] = useState("answered")
  const [notes, setNotes] = useState("")
  const [callbackAt, setCallbackAt] = useState("")
  const [qualified, setQualified] = useState(false)

  const save = useMutation({
    mutationFn: () => {
      if (!next.data) throw new Error("No contact selected")
      if (disposition === "callback" && !callbackAt) throw new Error("Pick a callback time")
      return apiSetDisposition(campaignId, next.data.contact_id, {
        disposition,
        notes: notes.trim() || undefined,
        callback_at: disposition === "callback" ? new Date(callbackAt).toISOString() : undefined,
        qualified: qualified || undefined,
      })
    },
    onSuccess: () => {
      toast.success("Outcome saved")
      setNotes("")
      setCallbackAt("")
      setQualified(false)
      setDisposition("answered")
      qc.invalidateQueries({ queryKey: ["tp-preview-next", campaignId] })
      qc.invalidateQueries({ queryKey: ["tp-stats", campaignId] })
      qc.invalidateQueries({ queryKey: ["tp-outcomes", campaignId] })
    },
    onError: (err) => toast.error("Could not save outcome", { description: getApiErrorMessage(err) }),
  })

  return (
    <Panel className="p-4">
      <ListState
        isLoading={next.isLoading}
        error={next.error}
        isEmpty={!next.data}
        emptyTitle="No contact is due right now"
        emptyHint="Contacts outside their calling window, on the DND registry, or waiting for a retry are skipped."
      >
        {next.data && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-base font-semibold text-stone-900">{next.data.name}</p>
                <p className="font-mono text-sm text-stone-600">{next.data.phone}</p>
                <p className="text-xs text-stone-500">
                  {next.data.timezone} · {next.data.attempts} previous attempt{next.data.attempts === 1 ? "" : "s"}
                </p>
              </div>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => next.refetch()}>
                Refresh
              </Button>
            </div>
            {canManage && (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  save.mutate()
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Disposition">
                    <NativeSelect value={disposition} onChange={(e) => setDisposition(e.target.value)}>
                      {(meta.data?.dispositions ?? ["answered", "no_answer", "callback", "qualified", "dnc"]).map((d) => (
                        <option key={d} value={d}>
                          {d.replace("_", " ")}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  {disposition === "callback" && (
                    <Field label="Call back at">
                      <Input type="datetime-local" value={callbackAt} onChange={(e) => setCallbackAt(e.target.value)} className="text-xs" />
                    </Field>
                  )}
                </div>
                <Field label="Notes">
                  <Input value={notes} onChange={(e) => setNotes(e.target.value)} className="text-xs" />
                </Field>
                <div className="flex items-center gap-2 text-xs">
                  <Switch checked={qualified} onCheckedChange={setQualified} />
                  Qualified lead (creates a CRM lead, or a ticket when CRM is unavailable)
                </div>
                <Button type="submit" className={primaryBtn} disabled={save.isPending}>
                  {save.isPending ? "Saving..." : "Save outcome"}
                </Button>
              </form>
            )}
          </div>
        )}
      </ListState>
    </Panel>
  )
}
