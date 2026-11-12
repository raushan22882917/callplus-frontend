"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarClock, MousePointerClick, MailOpen } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { BestTimeChoices } from "@/components/email/best-time"
import { formatSlot } from "@/components/email/email-assistant"
import { apiAutoSchedule, apiGetCampaignReport, apiGetSendTimes } from "@/lib/api/email-studio"
import type { SendSlot } from "@/lib/api/email-studio"
import { getApiErrorMessage } from "@/lib/api/client"
import type { ApiErrorLike } from "@/lib/api/client"

/** How one email campaign did: who opened, who clicked, and which links. Opens are an estimate and the card says so. */
export function EngagementCard({ campaignId, active }: { campaignId: string; active: boolean }) {
  const report = useQuery({
    queryKey: ["email-report", campaignId],
    queryFn: () => apiGetCampaignReport(campaignId),
    refetchInterval: active ? 15_000 : false,
  })
  const data = report.data
  return (
    <section className="rounded-2xl border border-border bg-card p-4" aria-label="Opens and clicks">
      <h3 className="text-[14px] font-medium text-foreground">Opens and clicks</h3>
      {report.isLoading ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Loading…</p>
      ) : report.isError || !data ? (
        <p className="mt-3 text-[13px] text-muted-foreground">The report could not be loaded.</p>
      ) : data.sent === 0 ? (
        <p className="mt-3 text-[13px] text-muted-foreground">Opens and clicks appear here once the email has gone out.</p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {[
              { label: "Opened", icon: MailOpen, count: data.opened, rate: data.open_rate },
              { label: "Clicked", icon: MousePointerClick, count: data.clicked, rate: data.click_rate },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border px-3 py-3">
                <dt className="flex items-center gap-1.5 text-[12px] text-muted-foreground"><item.icon className="h-3.5 w-3.5" aria-hidden />{item.label}</dt>
                <dd className="mt-1 flex items-baseline gap-2">
                  <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">{item.rate}%</span>
                  <span className="text-[12px] tabular-nums text-muted-foreground">{item.count} of {data.sent}</span>
                </dd>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, item.rate)}%` }} />
                </div>
              </div>
            ))}
          </dl>
          {data.links.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">Top links</p>
              <ul className="divide-y divide-border rounded-xl border border-border">
                {data.links.map((link) => (
                  <li key={link.url} className="flex items-center gap-3 px-3 py-2 text-[12.5px]">
                    <span className="min-w-0 flex-1 truncate text-foreground" title={link.url}>{link.url.replace(/^https?:\/\//, "")}</span>
                    <span className="tabular-nums text-muted-foreground">{link.people} {link.people === 1 ? "person" : "people"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-3 text-[12px] leading-snug text-muted-foreground">{data.note}</p>
        </>
      )}
    </section>
  )
}

/** Pick one of the AI's suggested times for this draft, and optionally start it in the same step. */
export function SmartSchedule({ campaignId, status, scheduledAt }: { campaignId: string; status: string; scheduledAt: string | null }) {
  const queryClient = useQueryClient()
  const times = useQuery({ queryKey: ["email-send-times"], queryFn: apiGetSendTimes, staleTime: 5 * 60_000 })
  const [chosen, setChosen] = React.useState<SendSlot | null>(null)
  const slots = times.data?.slots ?? []
  const current = chosen ?? slots[0] ?? null
  const done = (message: string) => {
    toast.success(message)
    void queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] })
    void queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    void queryClient.invalidateQueries({ queryKey: ["email-overview"] })
  }
  const schedule = useMutation({
    mutationFn: (launch: boolean) => apiAutoSchedule(campaignId, { at: current?.at, launch }),
    onSuccess: (result, launch) => done(launch ? `Scheduled for ${formatSlot(result.scheduled_at)}` : `Send time set to ${formatSlot(result.scheduled_at)}`),
    onError: (err: ApiErrorLike) => toast.error("Could not schedule it", { description: getApiErrorMessage(err, "Please try again.") }),
  })

  return (
    <section className="rounded-2xl border border-border bg-card p-4" aria-label="Smart schedule">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/15 text-primary" aria-hidden><CalendarClock className="h-3.5 w-3.5" strokeWidth={1.8} /></span>
        <div>
          <h3 className="text-[14px] font-medium text-foreground">Smart schedule</h3>
          <p className="text-[12px] text-muted-foreground">{scheduledAt ? `Currently set for ${formatSlot(scheduledAt)}.` : "Not scheduled yet. It sends when you start it."}</p>
        </div>
      </div>
      <div className="mt-3">
        {times.isLoading ? (
          <p className="text-[13px] text-muted-foreground">Finding the best times…</p>
        ) : slots.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Suggested times could not be loaded.</p>
        ) : (
          <>
            <BestTimeChoices slots={slots} value={current?.at} onPick={setChosen} formatAt={formatSlot} disabled={schedule.isPending} />
            {current && <p className="mt-2 text-[12px] text-muted-foreground">{current.reason}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {status === "draft" ? (
                <>
                  <Button size="sm" disabled={schedule.isPending} onClick={() => schedule.mutate(true)}>
                    {schedule.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                    Schedule and start
                  </Button>
                  <Button size="sm" variant="outline" disabled={schedule.isPending} onClick={() => schedule.mutate(false)}>Only set the time</Button>
                </>
              ) : (
                <Button size="sm" variant="outline" disabled={schedule.isPending} onClick={() => schedule.mutate(false)}>Move to this time</Button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
