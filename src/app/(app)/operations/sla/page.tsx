"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { RefreshCw } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SlaPolicies } from "@/components/operations/sla-policies"
import {
  CARD,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Stat,
  errorText,
  formatCountdown,
} from "@/components/operations/shared"
import { apiGetSlaSummary, apiGetTicketSla, type SLAClock } from "@/lib/api/operations"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"

const STATE_STYLE: Record<SLAClock["state"], { variant: "success" | "warning" | "destructive" | "info"; label: string }> = {
  ok: { variant: "info", label: "On track" },
  at_risk: { variant: "warning", label: "At risk" },
  breached: { variant: "destructive", label: "Breached" },
  met: { variant: "success", label: "Met" },
}

function Clock({ clock }: { clock: SLAClock }) {
  const s = STATE_STYLE[clock.state]
  return (
    <div className="flex flex-col gap-1">
      <Badge variant={s.variant} className="w-fit">
        {s.label}
      </Badge>
      <span
        className={cn(
          "text-[11px]",
          clock.state === "breached" ? "text-red-600" : "text-stone-500"
        )}
      >
        {clock.seconds_remaining === null
          ? new Date(clock.due_at).toLocaleString()
          : formatCountdown(clock.seconds_remaining)}
      </span>
    </div>
  )
}

export default function SlaPage() {
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const [view, setView] = useState<"open" | "breached" | "all">("open")

  const tickets = useQuery({
    queryKey: ["sla-tickets", tenantId],
    queryFn: () => apiGetTicketSla(),
    enabled: !!tenantId,
    refetchInterval: 30_000,
  })
  const summary = useQuery({
    queryKey: ["sla-summary", tenantId],
    queryFn: apiGetSlaSummary,
    enabled: !!tenantId,
    refetchInterval: 60_000,
  })

  const all = tickets.data ?? []
  const open = all.filter((t) => t.resolution.state !== "met" && t.ticket_status !== "resolved" && t.ticket_status !== "closed")
  const breached = all.filter((t) => t.breached)
  const atRisk = open.filter(
    (t) => !t.breached && (t.first_response.state === "at_risk" || t.resolution.state === "at_risk")
  )
  const shown = view === "open" ? open : view === "breached" ? breached : all

  return (
    <div className="space-y-6">
      <PageHeader
        active="sla"
        title="SLA"
        description="Live first-response and resolution countdowns for every ticket."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              tickets.refetch()
              summary.refetch()
            }}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Stat label="Tracked tickets" value={all.length} />
        <Stat label="Open" value={open.length} tone="text-blue-600" />
        <Stat label="At risk" value={atRisk.length} tone="text-amber-600" />
        <Stat label="Breached" value={breached.length} tone="text-red-600" />
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-stone-900">Breach board</h2>
          <div className="flex gap-1 rounded-lg bg-stone-100 p-1">
            {(["open", "breached", "all"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-medium capitalize",
                  view === v
                    ? "bg-card text-stone-900"
                    : "text-stone-500"
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
        {tickets.isLoading ? (
          <LoadingState label="Loading SLA clocks..." />
        ) : tickets.isError ? (
          <ErrorState message={errorText(tickets.error)} onRetry={() => tickets.refetch()} />
        ) : shown.length === 0 ? (
          <EmptyState
            title={view === "breached" ? "No breaches" : "No tickets in this view"}
            hint="Tickets get an SLA clock when a policy exists for their priority."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  {["Ticket", "Priority", "Department", "First response", "Resolution"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {shown.map((t) => (
                  <tr key={t.ticket_id} className="hover:bg-stone-50/80">
                    <td className="px-4 py-3">
                      <Link
                        href={`/tickets/${t.ticket_id}`}
                        className="font-medium text-stone-900 hover:underline line-clamp-1"
                      >
                        {t.subject}
                      </Link>
                      <span className="text-[11px] text-stone-400 font-mono">#{t.ticket_id.slice(0, 8)}</span>
                    </td>
                    <td className="px-4 py-3 capitalize">{t.priority}</td>
                    <td className="px-4 py-3 text-stone-500">{t.department ?? "Unassigned"}</td>
                    <td className="px-4 py-3">
                      <Clock clock={t.first_response} />
                    </td>
                    <td className="px-4 py-3">
                      <Clock clock={t.resolution} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className={`${CARD} overflow-hidden`}>
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-stone-900">By department and priority</h2>
        </div>
        {summary.isLoading ? (
          <LoadingState />
        ) : summary.isError ? (
          <ErrorState message={errorText(summary.error)} onRetry={() => summary.refetch()} />
        ) : (summary.data ?? []).length === 0 ? (
          <EmptyState title="No SLA data yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 text-stone-500">
                <tr>
                  {["Department", "Priority", "Total", "Open", "At risk", "Breached", "Met", "Compliance"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium text-[11px] ">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200/60">
                {(summary.data ?? []).map((r) => (
                  <tr key={`${r.department}-${r.priority}`}>
                    <td className="px-4 py-3 font-medium text-stone-900">{r.department}</td>
                    <td className="px-4 py-3 capitalize">{r.priority}</td>
                    <td className="px-4 py-3">{r.total}</td>
                    <td className="px-4 py-3">{r.open}</td>
                    <td className="px-4 py-3 text-amber-600">{r.at_risk}</td>
                    <td className="px-4 py-3 text-red-600">{r.breached}</td>
                    <td className="px-4 py-3 text-emerald-600">{r.met}</td>
                    <td className="px-4 py-3">{r.compliance_pct === null ? "—" : `${r.compliance_pct}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SlaPolicies />
    </div>
  )
}
