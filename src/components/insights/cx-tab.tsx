"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  apiComplaints,
  apiCustomerJourney,
  apiCustomerScores,
  apiCustomerValue,
  apiIntentDistribution,
  apiRepeatCallers,
  apiSentimentTrend,
  type CustomerScore,
} from "@/lib/api/insights"
import { formatDate, formatMoney } from "@/lib/utils"
import { CHART_TOOLTIP_STYLE, LevelBadge, Panel, QueryState, SeverityBadge, Stat } from "./bits"

function ScoreCell({ s }: { s: CustomerScore["churn_risk"] }) {
  return (
    <div title={s.factors.map((f) => `${f.points > 0 ? "+" : ""}${f.points} ${f.factor}`).join("\n") || "No factors"}>
      <span className="mr-2 font-semibold tabular-nums">{s.score}</span>
      <LevelBadge level={s.level} />
    </div>
  )
}

function JourneyDialog({ customer, onClose }: { customer: CustomerScore | null; onClose: () => void }) {
  const journey = useQuery({
    queryKey: ["insights", "journey", customer?.customer_id],
    queryFn: () => apiCustomerJourney(customer!.customer_id),
    enabled: !!customer,
  })
  return (
    <Dialog open={!!customer} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{customer?.name ?? "Customer"} journey</DialogTitle>
          <DialogDescription>Calls, WhatsApp conversations, tickets and payments, newest first.</DialogDescription>
        </DialogHeader>
        {customer && (
          <div className="grid gap-3 sm:grid-cols-2">
            {([["Churn risk", customer.churn_risk], ["Buying intent", customer.buying_intent]] as const).map(([label, s]) => (
              <div key={label} className="rounded-lg border p-3 text-sm">
                <p className="mb-1 flex items-center justify-between font-medium">{label} <LevelBadge level={s.level} /></p>
                <ul className="space-y-0.5 text-xs text-muted-foreground">
                  {s.factors.length === 0 && <li>No contributing factors</li>}
                  {s.factors.map((f, i) => <li key={i}>{f.points > 0 ? "+" : ""}{f.points} {f.factor}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}
        <QueryState query={journey} isEmpty={(d) => d.length === 0} emptyText="No activity recorded for this customer.">
          {(events) => (
            <ol className="space-y-3 border-l pl-4">
              {events.map((e) => (
                <li key={`${e.type}-${e.reference_id}`} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <Badge variant="outline">{e.type}</Badge> {e.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{formatDate(e.at)}{e.sentiment ? ` · ${e.sentiment}` : ""}</p>
                  {e.detail && <p className="mt-0.5 text-sm text-muted-foreground">{e.detail}</p>}
                </li>
              ))}
            </ol>
          )}
        </QueryState>
      </DialogContent>
    </Dialog>
  )
}

export function CXTab() {
  const [selected, setSelected] = useState<CustomerScore | null>(null)
  const [sort, setSort] = useState<"churn" | "buying">("churn")
  const trend = useQuery({ queryKey: ["insights", "sentiment"], queryFn: () => apiSentimentTrend(30) })
  const intents = useQuery({ queryKey: ["insights", "intents"], queryFn: () => apiIntentDistribution(30) })
  const complaints = useQuery({ queryKey: ["insights", "complaints"], queryFn: () => apiComplaints(30) })
  const scores = useQuery({ queryKey: ["insights", "customer-scores", sort], queryFn: () => apiCustomerScores(sort) })
  const repeat = useQuery({ queryKey: ["insights", "repeat"], queryFn: () => apiRepeatCallers(30) })
  const value = useQuery({ queryKey: ["insights", "value"], queryFn: apiCustomerValue })

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Sentiment trend" description="Share of analysed calls by caller sentiment, last 30 days.">
          <QueryState query={trend} isEmpty={(d) => d.length === 0} emptyText="No analysed calls in this period." height="h-64">
            {(data) => (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-foreground/10" />
                    <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" allowDecimals={false} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="positive" stackId="s" fill="#10b981" />
                    <Bar dataKey="neutral" stackId="s" fill="#a1a1aa" />
                    <Bar dataKey="negative" stackId="s" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </QueryState>
        </Panel>
        <Panel title="Net sentiment score" description="(positive - negative) / total per day; +1 is all happy, -1 all unhappy.">
          <QueryState query={trend} isEmpty={(d) => d.length === 0} emptyText="No analysed calls in this period." height="h-64">
            {(data) => (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-foreground/10" />
                    <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" tickFormatter={(d: string) => d.slice(5)} />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" domain={[-1, 1]} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="score" stroke="#34d399" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </QueryState>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Top call intents" description="What callers asked about, last 30 days.">
          <QueryState query={intents} isEmpty={(d) => d.length === 0} emptyText="No intents recorded yet." height="h-72">
            {(data) => (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <XAxis type="number" hide allowDecimals={false} />
                    <YAxis type="category" dataKey="intent" width={130} fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: "transparent" }} />
                    <Bar dataKey="count" fill="#34d399" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </QueryState>
        </Panel>
        <Panel title="Complaint severity" description="High: escalated while negative, or repeat complainer. Medium: complaint or escalation. Low: negative only.">
          <QueryState query={complaints} isEmpty={(d) => d.items.length === 0} emptyText="No complaints or negative calls in this period." height="h-72">
            {(data) => (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <Stat label="High" value={data.counts.high} />
                  <Stat label="Medium" value={data.counts.medium} />
                  <Stat label="Low" value={data.counts.low} />
                </div>
                <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border">
                  {data.items.map((c) => (
                    <li key={c.call_id} className="p-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={c.severity === "high" ? "critical" : c.severity === "medium" ? "major" : "minor"} />
                        <span className="font-medium">{c.customer_name ?? "Unknown caller"}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{formatDate(c.created_at)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{c.summary ?? c.intent ?? c.reasons.join(", ")}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </QueryState>
        </Panel>
      </div>

      <Panel
        title="Customer risk and intent"
        description="Rule-based scores from sentiment history, complaints, outcomes, open tickets and recency. Hover a score to see why. Select a customer for their journey."
      >
        <Tabs value={sort} onValueChange={(v) => setSort(v as "churn" | "buying")}>
          <TabsList>
            <TabsTrigger value="churn">Highest churn risk</TabsTrigger>
            <TabsTrigger value="buying">Highest buying intent</TabsTrigger>
          </TabsList>
          <TabsContent value={sort}>
            <QueryState query={scores} isEmpty={(d) => d.length === 0} emptyText="No customers with analysed calls yet.">
              {(rows) => (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Calls</TableHead>
                        <TableHead>Last contact</TableHead>
                        <TableHead>Churn risk</TableHead>
                        <TableHead>Buying intent</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={r.customer_id} className="cursor-pointer" onClick={() => setSelected(r)}>
                          <TableCell>
                            <button type="button" className="font-medium hover:underline" onClick={() => setSelected(r)}>{r.name ?? "Unknown"}</button>
                            <p className="text-xs text-muted-foreground">{r.phone}</p>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{r.calls}</TableCell>
                          <TableCell>{formatDate(r.last_contact)}</TableCell>
                          <TableCell><ScoreCell s={r.churn_risk} /></TableCell>
                          <TableCell><ScoreCell s={r.buying_intent} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </QueryState>
          </TabsContent>
        </Tabs>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Repeat callers" description="Inbound numbers that called 2+ times in 30 days.">
          <QueryState query={repeat} isEmpty={(d) => d.length === 0} emptyText="No repeat callers in this period.">
            {(rows) => (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Caller</TableHead><TableHead className="text-right">Calls</TableHead><TableHead className="text-right">Complaints</TableHead><TableHead>Last call</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.phone}>
                      <TableCell>{r.customer_name ?? r.phone}<p className="text-xs text-muted-foreground">{r.customer_name ? r.phone : ""}</p></TableCell>
                      <TableCell className="text-right tabular-nums">{r.call_count}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.complaint_count}</TableCell>
                      <TableCell>{formatDate(r.last_call)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryState>
        </Panel>
        <Panel title="Customer value" description="Net captured payments per customer (refunds subtracted).">
          <QueryState query={value} isEmpty={(d) => d.length === 0} emptyText="No payments recorded yet.">
            {(rows) => (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Customer</TableHead><TableHead className="text-right">Payments</TableHead><TableHead className="text-right">Net value</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.customer_id}>
                      <TableCell>{r.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.payments}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatMoney(r.net_paise)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </QueryState>
        </Panel>
      </div>
      <JourneyDialog customer={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
