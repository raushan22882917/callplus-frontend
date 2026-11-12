"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { formatDate } from "@/lib/utils"
import { apiGetGuardrailEvents, KIND_META, KINDS, GuardrailKind } from "@/lib/api/guardrails"

const selectClass =
  "h-9 rounded-md border border-input bg-transparent px-3 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"

export function EventsTab() {
  const [kind, setKind] = useState("")
  const query = useQuery({ queryKey: ["guardrail-events", kind], queryFn: () => apiGetGuardrailEvents(kind) })
  const events = query.data ?? []

  return (
    <div className="space-y-3">
      <select aria-label="Filter by rule type" value={kind} onChange={(e) => setKind(e.target.value)} className={selectClass}>
        <option value="">All rule types</option>
        {KINDS.map((k) => (
          <option key={k} value={k}>{KIND_META[k].label}</option>
        ))}
      </select>
      <Card className="overflow-hidden">
        {query.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Spinner className="h-5 w-5 animate-spin" />
            <span className="text-xs">Loading events...</span>
          </div>
        ) : query.isError ? (
          <p className="py-16 text-center text-xs text-red-600">Could not load guardrail events.</p>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center text-muted-foreground">
            <ShieldCheck className="mb-3 h-10 w-10 stroke-1" />
            <p className="text-sm font-medium text-foreground">No guardrail triggers yet</p>
            <p className="mt-1 max-w-sm text-xs">Events appear here when a reply is replaced or a call is escalated by a rule.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium">Rule</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Excerpt</th>
                  <th className="px-4 py-3 font-medium">Call</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {events.map((ev) => (
                  <tr key={ev.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(ev.created_at)}</td>
                    <td className="px-4 py-3">{KIND_META[ev.rule_kind as GuardrailKind]?.label ?? ev.rule_kind}</td>
                    <td className="px-4 py-3"><Badge variant="secondary" className="text-[10px]">{ev.action.replace(/_/g, " ")}</Badge></td>
                    <td className="max-w-md px-4 py-3 text-muted-foreground">{ev.excerpt || "—"}</td>
                    <td className="px-4 py-3">
                      {ev.call_id ? <Link href={`/calls/${ev.call_id}`} className="text-primary underline-offset-2 hover:underline">View</Link> : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
