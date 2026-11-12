"use client"

import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { CostAlert, CostBreakdown } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"
import { Panel, Stat } from "@/components/insights/bits"
import { money } from "./format"

function DailyBars({ data }: { data: CostBreakdown }) {
  const max = Math.max(...data.daily.map((d) => d.cost), 0)
  if (max === 0) return <p className="py-6 text-center text-sm text-muted-foreground">No call costs yet this month.</p>
  return (
    <div className="flex h-40 items-end gap-1" role="img" aria-label={`Daily call cost this month, highest ${money(max, data.currency)}`}>
      {data.daily.map((d) => (
        <div key={d.date} className="group relative flex h-full flex-1 items-end">
          <div
            className="w-full min-w-[3px] rounded-t bg-primary transition-colors group-hover:bg-primary/85"
            style={{ height: `${Math.max((d.cost / max) * 100, 2)}%` }}
            title={`${d.date}: ${money(d.cost, data.currency)} · ${d.calls} calls · ${d.minutes} min`}
          />
        </div>
      ))}
    </div>
  )
}

export function Breakdown({ data }: { data: CostBreakdown }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total this month" value={money(data.total, data.currency)} hint={data.rates_source === "pricing_plan" ? "At your plan's rates" : "At default rates"} />
        <Stat label="Average per call" value={data.avg_cost_per_call == null ? "-" : money(data.avg_cost_per_call, data.currency)} />
        <Stat label="Average per minute" value={data.avg_cost_per_minute == null ? "-" : money(data.avg_cost_per_minute, data.currency)} />
      </div>

      <Panel title="Cost per day" description="Call cost for each day of the month. Hover a bar for details.">
        <DailyBars data={data} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="By AI agent" description="Which agent the minutes were spent on.">
          {data.by_agent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No AI calls this month.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agent</TableHead>
                  <TableHead className="text-right">Calls</TableHead>
                  <TableHead className="text-right">Minutes</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.by_agent.map((a) => (
                  <TableRow key={a.agent_id}>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.calls}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.minutes}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(a.cost, data.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <Panel title="Most expensive calls" description="The longest calls this month, usually where to look first.">
          {data.top_calls.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No calls this month.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Call</TableHead>
                  <TableHead className="text-right">Minutes</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.top_calls.map((c) => (
                  <TableRow key={c.call_id}>
                    <TableCell>
                      <span className="font-medium tabular-nums">{c.number ?? "Unknown"}</span>
                      <span className="block text-xs text-muted-foreground">
                        {c.direction} · {formatDate(c.at)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{c.minutes}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(c.cost, data.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>
    </div>
  )
}

export function AlertHistory({ alerts }: { alerts: CostAlert[] }) {
  return (
    <Panel title="Recent alerts" description="Budget warnings and calls that were blocked by a limit.">
      {alerts.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing yet. You&apos;ll see warnings here as spend grows.</p>
      ) : (
        <ul className="divide-y">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="space-y-0.5">
                <p>{a.message}</p>
                <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
              </div>
              <Badge variant={a.kind === "blocked" ? "destructive" : a.level >= 100 ? "destructive" : "warning"}>
                {a.kind === "blocked" ? "Blocked" : `${a.level}%`}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
