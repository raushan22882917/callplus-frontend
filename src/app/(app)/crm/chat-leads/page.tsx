"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Download, Search } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { QueryState, Stat } from "@/components/insights/bits"
import { LeadDetail } from "@/components/leads/lead-detail"
import { CALL_STATUS_LABEL, CALL_STATUS_VARIANT, needsFollowUp } from "@/components/leads/lead-status"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiExportWidgetLeads, apiGetWidgetLeadSummary, apiListWidgetLeads } from "@/lib/api/widget-leads"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { LeadCallStatus } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"

import { PageTitle } from "@/components/app/page-header"
const STATUS_CHOICES: { value: "" | LeadCallStatus; label: string }[] = [
  { value: "", label: "All leads" },
  { value: "calling", label: "Calling now" },
  { value: "completed", label: "Spoke with them" },
  { value: "no_answer", label: "No answer" },
  { value: "failed", label: "Call failed" },
  { value: "blocked", label: "Couldn't call" },
  { value: "requested", label: "Waiting for a call" },
]

export default function ChatLeadsPage() {
  const canExport = useAuthStore((s) => s.hasPermission("customers.manage"))
  const [status, setStatus] = useState<"" | LeadCallStatus>("")
  const [search, setSearch] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const filters = { call_status: status || undefined, q: search.trim() || undefined }

  const summary = useQuery({ queryKey: ["widget-lead-summary"], queryFn: () => apiGetWidgetLeadSummary(30) })
  const leads = useQuery({ queryKey: ["widget-leads", filters.call_status, filters.q], queryFn: () => apiListWidgetLeads(filters) })

  const exportCsv = async () => {
    setExporting(true)
    try {
      const url = URL.createObjectURL(await apiExportWidgetLeads(filters))
      const link = document.createElement("a")
      link.href = url
      link.download = "chat-leads.csv"
      link.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast.error("Couldn't export", { description: getApiErrorMessage(e, "Try again") })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <PageTitle title="Chat leads" description={<>People who left their details in your website chat, and what happened when they asked for a call.</>} />
        </div>
        {canExport && (
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting}>
            {exporting ? <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Download className="mr-2 h-3.5 w-3.5" />}
            Export CSV
          </Button>
        )}
      </div>

      <QueryState query={summary} emptyText="" height="h-24">
        {(s) => (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label="New leads" value={s.leads} hint="Last 30 days" />
            <Stat label="Left a phone number" value={s.with_phone} />
            <Stat label="Asked for a call" value={s.call_requests} />
            <Stat label="Spoke with them" value={s.calls_completed} />
            <Stat label="Need a person" value={s.needs_follow_up} hint="No answer, failed or waiting" />
          </div>
        )}
      </QueryState>

      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input aria-label="Search leads" placeholder="Search name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8" />
        </div>
        <select
          aria-label="Call status"
          value={status}
          onChange={(e) => setStatus(e.target.value as "" | LeadCallStatus)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
        >
          {STATUS_CHOICES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <QueryState query={leads} isEmpty={(d) => d.length === 0} emptyText="No leads yet. Turn on the details form in your web chat settings, and they will appear here." height="h-64">
        {(items) => (
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Wants</TableHead>
                  <TableHead>Call</TableHead>
                  <TableHead className="text-right">Came in</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((l) => (
                  <TableRow key={l.id} className="cursor-pointer" onClick={() => setOpenId(l.id)}>
                    <TableCell>
                      <button type="button" className="text-left font-medium hover:underline" onClick={() => setOpenId(l.id)}>
                        {l.name ?? "Unknown"}
                      </button>
                      <span className="block text-xs text-muted-foreground">{[l.phone, l.email].filter(Boolean).join(" · ") || "-"}</span>
                    </TableCell>
                    <TableCell className="max-w-[16rem] truncate text-muted-foreground">{l.interest ?? "-"}</TableCell>
                    <TableCell>
                      <Badge variant={CALL_STATUS_VARIANT[l.call_status]}>{CALL_STATUS_LABEL[l.call_status]}</Badge>
                      {needsFollowUp(l.call_status) && <span className="ml-1.5 text-xs text-amber-600">needs you</span>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-muted-foreground">{formatDate(l.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </QueryState>

      {openId && <LeadDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}
