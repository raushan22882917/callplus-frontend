"use client"

import Link from "next/link"
import { Clock3, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusDot } from "@/components/ui/badge"
import { percent } from "@/lib/api/email-studio"
import type { EmailCampaignStat } from "@/lib/api/email-studio"
import { formatDate } from "@/lib/utils"

export interface ListedCampaign {
  id: string
  name: string
  status: string
  scheduled_at?: string | null
  email_subject?: string | null
}

function whenText(campaign: ListedCampaign): string {
  if (campaign.scheduled_at && (campaign.status === "draft" || campaign.status === "scheduled")) return `Sends ${formatDate(campaign.scheduled_at)}`
  if (campaign.status === "draft") return "Sends when you start it"
  if (campaign.status === "running") return "Sending now"
  if (campaign.status === "paused") return "Paused"
  return campaign.scheduled_at ? formatDate(campaign.scheduled_at) : "Finished"
}

function Metric({ label, value, part, whole }: { label: string; value: string; part?: number; whole?: number }) {
  const width = whole && whole > 0 && part !== undefined ? Math.min(100, (100 * part) / whole) : 0
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-[15px] font-semibold leading-tight tabular-nums text-foreground">{value}</p>
      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-border" aria-hidden>
        <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
      </div>
    </div>
  )
}

/** One row per email campaign, with how it went. The row's own actions stay beside it. */
export function EmailCampaignList({
  campaigns,
  stats,
  canManage,
  busy,
  onLaunch,
  onPause,
  onResume,
}: {
  campaigns: ListedCampaign[]
  stats: EmailCampaignStat[]
  canManage: boolean
  busy: boolean
  onLaunch: (id: string) => void
  onPause: (id: string) => void
  onResume: (id: string) => void
}) {
  const byId = new Map(stats.map((stat) => [stat.id, stat]))
  return (
    <ul className="overflow-hidden rounded-2xl border border-border bg-card" aria-label="Email campaigns">
      {campaigns.map((campaign) => {
        const stat = byId.get(campaign.id)
        const sent = stat?.sent ?? 0
        const waiting = stat?.pending ?? 0
        const started = sent > 0
        return (
          <li key={campaign.id} className="border-b border-border last:border-b-0">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3.5 sm:px-5">
              <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:grid" aria-hidden>
                <Mail className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <Link href={`/campaigns/${campaign.id}`} className="truncate text-[14px] font-medium text-foreground hover:underline underline-offset-2">
                    {campaign.name}
                  </Link>
                  <StatusDot status={campaign.status} />
                </div>
                <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{campaign.email_subject || "No subject yet"}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
                  <Clock3 className="h-3 w-3" aria-hidden />
                  {whenText(campaign)}
                </p>
              </div>
              <div className="grid w-full shrink-0 grid-cols-3 gap-4 sm:w-[19rem]">
                {started ? (
                  <>
                    <Metric label="Sent" value={String(sent)} part={sent} whole={sent} />
                    <Metric label="Opened" value={percent(stat?.opened ?? 0, sent)} part={stat?.opened ?? 0} whole={sent} />
                    <Metric label="Clicked" value={percent(stat?.clicked ?? 0, sent)} part={stat?.clicked ?? 0} whole={sent} />
                  </>
                ) : (
                  <p className="col-span-3 self-center text-[12.5px] text-muted-foreground">
                    {waiting > 0 ? `${waiting} ${waiting === 1 ? "person" : "people"} lined up` : "No one added yet"}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {canManage && campaign.status === "draft" && (
                  <Button size="sm" variant="outline" onClick={() => onLaunch(campaign.id)} disabled={busy}>Launch</Button>
                )}
                {canManage && campaign.status === "running" && (
                  <Button size="sm" variant="outline" onClick={() => onPause(campaign.id)} disabled={busy}>Pause</Button>
                )}
                {canManage && campaign.status === "paused" && (
                  <Button size="sm" variant="outline" onClick={() => onResume(campaign.id)} disabled={busy}>Resume</Button>
                )}
                <Button variant="ghost" size="sm" asChild className="text-muted-foreground">
                  <Link href={`/campaigns/${campaign.id}`}>Open</Link>
                </Button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
