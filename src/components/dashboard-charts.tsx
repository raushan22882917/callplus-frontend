"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

export function CallsAreaChart({ chartData }: { chartData: readonly object[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="callColor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b8bff" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#3b8bff" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-foreground/10" vertical={false} />
          <XAxis
            dataKey="day"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
              color: "var(--card-foreground)",
              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#5eb0ff"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#callColor)"
          />
        </AreaChart>
      </ResponsiveContainer>
  )
}

export function StatusBarChart({ statusData }: { statusData: readonly object[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
        <BarChart data={statusData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-foreground/10" horizontal={false} />
          <XAxis type="number" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="status"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            width={80}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--card)",
              borderColor: "var(--border)",
              borderRadius: "0.5rem",
              fontSize: "12px",
              color: "var(--card-foreground)",
              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
            }}
          />
          <Bar dataKey="count" fill="#5eb0ff" radius={[0, 6, 6, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
  )
}
