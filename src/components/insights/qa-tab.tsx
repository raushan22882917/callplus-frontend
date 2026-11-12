"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { apiGetQASummary, apiListQAScores } from "@/lib/api/insights"
import { formatDate, formatDuration } from "@/lib/utils"
import { Panel, QueryState, ScoreValue, Stat } from "./bits"
import { ScorecardManager } from "./scorecard-manager"

export function QATab() {
  const summary = useQuery({ queryKey: ["insights", "qa-summary"], queryFn: () => apiGetQASummary(30) })
  const scores = useQuery({ queryKey: ["insights", "qa-scores"], queryFn: () => apiListQAScores({ limit: 100 }) })
  const s = summary.data

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Calls scored (30d)" value={s?.scored_calls ?? "-"} />
        <Stat label="Average overall" value={<ScoreValue value={s?.avg_overall ?? null} />} />
        <Stat label="Compliance" value={<ScoreValue value={s?.avg_compliance ?? null} />} />
        <Stat label="Communication" value={<ScoreValue value={s?.avg_communication ?? null} />} />
        <Stat label="With critical problems" value={s?.calls_with_critical_problems ?? "-"} />
      </div>

      <Panel title="Scored calls" description="Newest first. Select a call to see its scorecard result and problems.">
        <QueryState query={scores} isEmpty={(d) => d.length === 0} emptyText="No calls scored yet. Calls are scored automatically after they finish, or rescore one from its detail page.">
          {(rows) => (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Call</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead className="text-right">Overall</TableHead>
                    <TableHead className="text-right">Compliance</TableHead>
                    <TableHead className="text-right">Comms</TableHead>
                    <TableHead className="text-right">Resolution</TableHead>
                    <TableHead className="text-right">Sales</TableHead>
                    <TableHead>Problems</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Link href={`/insights/qa/${r.call_id}`} className="font-medium hover:underline">
                          {r.customer_name ?? "Unknown caller"}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(r.call_created_at)} · {r.direction} · {formatDuration(r.duration_seconds)}
                        </p>
                      </TableCell>
                      <TableCell>{r.agent_name ?? "-"}</TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.overall} /></TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.compliance} /></TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.communication} /></TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.resolution} /></TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.sales} /></TableCell>
                      <TableCell>
                        {r.problems.length === 0 ? (
                          <span className="text-muted-foreground">None</span>
                        ) : (
                          <Badge variant={r.problems.some((p) => p.severity === "critical") ? "destructive" : "warning"}>
                            {r.problems.length}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </QueryState>
      </Panel>

      <Panel title="QA scorecards">
        <ScorecardManager />
      </Panel>
    </div>
  )
}
