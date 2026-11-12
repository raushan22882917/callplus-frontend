"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { apiForecast } from "@/lib/api/insights"
import { CHART_TOOLTIP_STYLE, Panel, QueryState, Stat } from "./bits"

export function ForecastTab() {
  const [aht, setAht] = useState("")
  const tzOffset = -new Date().getTimezoneOffset()
  const ahtValue = aht && Number(aht) >= 10 ? Number(aht) : undefined
  const query = useQuery({
    queryKey: ["insights", "forecast", tzOffset, ahtValue],
    queryFn: () => apiForecast(tzOffset, ahtValue),
  })
  const [day, setDay] = useState(0)

  return (
    <QueryState query={query} emptyText="No data." height="h-64">
      {(d) => {
        const selected = d.forecast[Math.min(day, d.forecast.length - 1)]
        const staffing = d.staffing?.[Math.min(day, d.forecast.length - 1)]
        const chart = selected.hourly.map((calls, h) => ({
          hour: `${String(h).padStart(2, "0")}:00`,
          calls,
          agents: staffing?.hourly_agents[h] ?? 0,
        }))
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="History used" value={`${d.history_calls} calls`} hint={`last ${d.window_weeks} weeks`} />
              <Stat label="Expected calls" value={selected.total} hint={`${selected.weekday} ${selected.date}`} />
              <Stat label="Peak handlers needed" value={staffing?.peak_agents ?? "-"} hint="concurrent, in the busiest hour" />
              <Stat label="Avg handle time" value={d.aht_seconds ? `${d.aht_seconds}s` : "-"} hint={d.aht_source ?? "no completed calls yet"} />
            </div>
            <Panel
              title="Forecast and staffing"
              description={`Moving average per weekday-hour over the last ${d.window_weeks} weeks. Staffing uses Erlang C: ${Math.round(d.assumptions.target_service_level * 100)}% of calls answered within ${d.assumptions.answer_seconds}s, occupancy at most ${Math.round(d.assumptions.max_occupancy * 100)}%.`}
            >
              <div className="mb-4 flex flex-wrap items-end gap-4">
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Forecast day">
                  {d.forecast.map((f, i) => (
                    <button
                      key={f.date}
                      type="button"
                      role="tab"
                      aria-selected={i === day}
                      onClick={() => setDay(i)}
                      className={`rounded-md border px-2.5 py-1 text-xs ${i === day ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                    >
                      {f.weekday.slice(0, 3)} {f.date.slice(5)}
                    </button>
                  ))}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="aht-override" className="text-xs">Override handle time (seconds)</Label>
                  <Input id="aht-override" type="number" min={10} className="h-8 w-40" placeholder={d.aht_seconds ? String(d.aht_seconds) : "e.g. 180"} value={aht} onChange={(e) => setAht(e.target.value)} />
                </div>
              </div>
              {d.history_calls === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No call history in this window, so there is nothing to forecast from yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-foreground/10" />
                      <XAxis dataKey="hour" fontSize={10} tickLine={false} axisLine={false} stroke="#71717a" interval={2} />
                      <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#71717a" />
                      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                      <Bar dataKey="calls" name="Expected calls" fill="#34d399" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Panel>
            {d.staffing && d.history_calls > 0 && (
              <Panel title="Staffing recommendation" description="Concurrent handlers (human or AI lines) needed per hour on the selected day.">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Hour</TableHead>
                        {chart.map((c) => <TableHead key={c.hour} className="px-2 text-center text-xs">{c.hour.slice(0, 2)}</TableHead>)}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">Calls</TableCell>
                        {chart.map((c) => <TableCell key={c.hour} className="px-2 text-center tabular-nums">{c.calls}</TableCell>)}
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium">Handlers</TableCell>
                        {chart.map((c) => <TableCell key={c.hour} className="px-2 text-center font-semibold tabular-nums">{c.agents}</TableCell>)}
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </Panel>
            )}
          </div>
        )
      }}
    </QueryState>
  )
}
