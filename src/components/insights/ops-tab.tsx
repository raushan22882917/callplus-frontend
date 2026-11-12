"use client"

import { useQuery } from "@tanstack/react-query"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { StatusBadge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { apiAgentStats, apiAIStats, apiCampaignStats, apiHumanAgentStats } from "@/lib/api/insights"
import { formatDuration, formatMoney } from "@/lib/utils"
import { CHART_TOOLTIP_STYLE, Panel, pct, QueryState, ScoreValue, Stat } from "./bits"

export function AITab() {
  const ai = useQuery({ queryKey: ["insights", "ai"], queryFn: () => apiAIStats(30) })
  return (
    <QueryState query={ai} emptyText="No data." height="h-64">
      {(d) => (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="AI calls (30d)" value={d.ai_calls} hint={`${d.completed} completed`} />
            <Stat label="Resolution rate" value={pct(d.resolution_rate)} hint={`of ${d.analysed_calls} analysed calls`} />
            <Stat label="Escalation rate" value={pct(d.escalation_rate)} />
            <Stat label="Failed calls" value={d.failed_calls} hint={`failure rate ${pct(d.failure_rate)}`} />
            <Stat label="Talk time" value={`${d.total_minutes} min`} />
            <Stat label="Estimated cost" value={formatMoney(d.total_cost_paise)} hint={`at ${formatMoney(d.cost_paise_per_minute)}/min`} />
            <Stat label="Cost per AI call" value={d.cost_per_call_paise == null ? "-" : formatMoney(d.cost_per_call_paise)} />
          </div>
          <Panel title="AI-handled calls per day" description="Cost uses a configurable per-minute rate (server setting ai_call_cost_paise_per_minute); it is an estimate, not billing.">
            {d.daily.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No AI calls in this period.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={d.daily} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-foreground/10" />
                    <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" tickFormatter={(x: string) => x.slice(5)} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" allowDecimals={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Area type="monotone" dataKey="calls" stroke="#34d399" fill="#34d399" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="resolved" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="escalated" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
      )}
    </QueryState>
  )
}

export function AgentsCampaignsTab() {
  const agents = useQuery({ queryKey: ["insights", "agents"], queryFn: () => apiAgentStats(30) })
  const campaigns = useQuery({ queryKey: ["insights", "campaigns"], queryFn: apiCampaignStats })
  const humans = useQuery({ queryKey: ["insights", "human-agents"], queryFn: () => apiHumanAgentStats(30) })
  return (
    <div className="space-y-6">
      <Panel title="Agent analytics" description="AI agents, last 30 days. AHT is the average length of completed calls.">
        <QueryState query={agents} isEmpty={(d) => d.length === 0} emptyText="No agents yet.">
          {(rows) => (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead className="text-right">Calls</TableHead>
                    <TableHead className="text-right">Completed</TableHead>
                    <TableHead className="text-right">AHT</TableHead>
                    <TableHead className="text-right">Resolution</TableHead>
                    <TableHead className="text-right">Escalation</TableHead>
                    <TableHead className="text-right">QA score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.agent_id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.calls}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.completed}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.aht_seconds == null ? "-" : formatDuration(r.aht_seconds)}</TableCell>
                      <TableCell className="text-right tabular-nums">{pct(r.resolution_rate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{pct(r.escalation_rate)}</TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.avg_qa_score} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </QueryState>
      </Panel>
      <Panel title="Human agent analytics" description="Staff, last 30 days, for calls they took over from the AI in the workspace.">
        <QueryState query={humans} isEmpty={(d) => d.length === 0} emptyText="No calls have been taken over by staff yet.">
          {(rows) => (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead className="text-right">Calls</TableHead>
                    <TableHead className="text-right">AHT</TableHead>
                    <TableHead className="text-right">Resolution</TableHead>
                    <TableHead className="text-right">Positive</TableHead>
                    <TableHead className="text-right">Negative</TableHead>
                    <TableHead className="text-right">QA score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.user_id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.calls}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.aht_seconds == null ? "-" : formatDuration(r.aht_seconds)}</TableCell>
                      <TableCell className="text-right tabular-nums">{pct(r.resolution_rate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.positive_calls}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.negative_calls}</TableCell>
                      <TableCell className="text-right"><ScoreValue value={r.avg_qa_score} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </QueryState>
      </Panel>
      <Panel
        title="Campaign analytics"
        description="Connected = call completed and the caller spoke. Qualified = sale interest, booking or callback. Converted = booking requested or a payment captured after the attempt."
      >
        <QueryState query={campaigns} isEmpty={(d) => d.length === 0} emptyText="No campaigns yet.">
          {(rows) => (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Contacts</TableHead>
                    <TableHead className="text-right">Calls</TableHead>
                    <TableHead className="text-right">Connected</TableHead>
                    <TableHead className="text-right">Qualified</TableHead>
                    <TableHead className="text-right">Converted</TableHead>
                    <TableHead className="text-right">Conversion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.campaign_id}>
                      <TableCell className="font-medium">{r.name}<p className="text-xs text-muted-foreground">{r.channel}</p></TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                      <TableCell className="text-right tabular-nums">{r.contacts}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.channel === "voice" ? r.calls : "-"}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.channel === "voice" ? r.connected : "-"}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.channel === "voice" ? r.qualified : "-"}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.channel === "voice" ? r.converted : "-"}</TableCell>
                      <TableCell className="text-right tabular-nums">{pct(r.conversion_rate)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </QueryState>
      </Panel>
    </div>
  )
}
