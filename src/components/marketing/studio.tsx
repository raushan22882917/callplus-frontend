"use client"

import * as React from "react"
import Link from "next/link"
import { Search } from "lucide-react"
import { EmptyState } from "@/components/app/empty-state"
import type { EmptyKind } from "@/components/art/scenes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusDot } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

function shortDay(iso: string) {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

export function DayBars({
  title,
  rows,
  series,
  loading = false,
  emptyText = "Nothing in the last 30 days.",
}: {
  title: string
  rows: { day: string; values: number[] }[]
  series: { label: string; bar: string }[]
  loading?: boolean
  emptyText?: string
}) {
  const max = Math.max(1, ...rows.flatMap((row) => row.values))
  const empty = rows.length === 0 || rows.every((row) => row.values.every((value) => value === 0))
  const ticks = [0, Math.floor((rows.length - 1) / 2), rows.length - 1].filter((index, position, all) => index >= 0 && all.indexOf(index) === position)

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium text-foreground">{title}</h2>
        <ul className="flex flex-wrap gap-3 text-[12px] text-muted-foreground">
          {series.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className={cn("h-2 w-2 rounded-sm", item.bar)} aria-hidden />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
      {loading || empty ? (
        <p className="flex h-36 items-center text-[13px] text-muted-foreground">{loading ? "Loading…" : emptyText}</p>
      ) : (
        <div className="mt-4 flex h-36 items-end gap-px" role="img" aria-label={title}>
          {rows.map((row) => (
            <div key={row.day} title={row.values.map((value, index) => `${series[index]?.label ?? "Value"} ${value}`).join(", ") + ` on ${shortDay(row.day)}`} className="flex h-full min-w-0 flex-1 items-end justify-center gap-px">
              {row.values.map((value, index) => (
                <div
                  key={series[index]?.label ?? index}
                  className={cn("w-1/2 max-w-1.5 rounded-sm", series[index]?.bar)}
                  style={{ height: value === 0 ? 2 : `${Math.max(8, (value / max) * 100)}%` }}
                />
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="mt-2 flex justify-between text-[12px] text-muted-foreground">
        {ticks.map((index) => (
          <span key={rows[index]?.day ?? index}>{rows[index] ? shortDay(rows[index].day) : ""}</span>
        ))}
      </div>
    </section>
  )
}

export type CalendarMark = { id: string; day: string; label: string; href?: string }

export function MonthBoard({
  cursor,
  onChange,
  marks,
  empty,
}: {
  cursor: Date
  onChange: (next: Date) => void
  marks: CalendarMark[]
  empty: string
}) {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`
  const monthMarks = marks.filter((mark) => mark.day.startsWith(prefix))
  const byDay = new Map<string, CalendarMark[]>()
  for (const mark of monthMarks) byDay.set(mark.day, [...(byDay.get(mark.day) ?? []), mark])
  const first = new Date(year, month, 1)
  const start = new Date(first)
  start.setDate(1 - first.getDay())
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
  const today = dayKey(new Date())
  const agenda = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b))

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-medium text-foreground">{cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(new Date(year, month - 1, 1))}>Previous</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(new Date())}>Today</Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(new Date(year, month + 1, 1))}>Next</Button>
        </div>
      </div>
      <div className="space-y-2 md:hidden">
        {agenda.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">{empty}</p>
        ) : agenda.map(([day, items]) => (
          <section key={day} className="rounded-2xl border border-border bg-card px-4 py-3">
            <h3 className="text-[13px] font-medium text-foreground">{shortDay(day)}</h3>
            <ul className="mt-2 space-y-1.5">
              {items.map((item) => (
                <li key={item.id}>
                  {item.href ? (
                    <Link href={item.href} className="block truncate text-[13px] text-foreground hover:underline">{item.label}</Link>
                  ) : (
                    <p className="truncate text-[13px] text-foreground">{item.label}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-border md:grid md:grid-cols-7 md:gap-px">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
          <div key={label} className="bg-card px-2 py-2 text-[12px] font-medium text-muted-foreground">{label}</div>
        ))}
        {cells.map((date) => {
          const key = dayKey(date)
          const items = byDay.get(key) ?? []
          const inMonth = date.getMonth() === month
          return (
            <div key={key} className={cn("min-h-28 bg-card p-2", !inMonth && "opacity-40")}>
              <p className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums text-muted-foreground", key === today && "bg-primary text-white")}>{date.getDate()}</p>
              <ul className="mt-1 space-y-1">
                {items.slice(0, 2).map((item) => (
                  <li key={item.id}>
                    {item.href ? (
                      <Link href={item.href} className="block truncate rounded-md bg-primary/15 px-1.5 py-0.5 text-[12px] text-foreground">{item.label}</Link>
                    ) : (
                      <p className="truncate rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[12px] text-foreground">{item.label}</p>
                    )}
                  </li>
                ))}
                {items.length > 2 && <li className="px-1 text-[12px] text-muted-foreground">+{items.length - 2} more</li>}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CampaignResults({
  loading,
  failed,
  rows,
  empty,
}: {
  loading: boolean
  failed: boolean
  rows: { id: string; name: string; status: string; sent: number; failed: number; pending: number }[]
  empty: string
}) {
  return (
    <section className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead className="border-b border-border text-[12px] text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">Campaign</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right font-medium">Sent</th>
            <th className="px-4 py-3 text-right font-medium">Failed</th>
            <th className="px-4 py-3 text-right font-medium">Waiting</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td className="px-4 py-8 text-muted-foreground" colSpan={5}>Loading reports…</td></tr>
          ) : failed ? (
            <tr><td className="px-4 py-8 text-muted-foreground" colSpan={5}>Reports could not be loaded.</td></tr>
          ) : rows.length === 0 ? (
            <tr><td className="px-4 py-8 text-muted-foreground" colSpan={5}>{empty}</td></tr>
          ) : rows.map((campaign) => (
            <tr key={campaign.id} className="border-b border-border last:border-b-0">
              <td className="px-4 py-3"><Link href={`/campaigns/${campaign.id}`} className="font-medium text-foreground hover:underline">{campaign.name}</Link></td>
              <td className="px-4 py-3"><StatusDot status={campaign.status} /></td>
              <td className="px-4 py-3 text-right tabular-nums">{campaign.sent}</td>
              <td className="px-4 py-3 text-right tabular-nums">{campaign.failed}</td>
              <td className="px-4 py-3 text-right tabular-nums">{campaign.pending}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function PersonList({
  people,
  loading,
  failed,
  emptyTitle,
  emptyDescription,
  art = "customers",
}: {
  people: { id: string; href: string; name: string; detail: string }[]
  loading: boolean
  failed: boolean
  emptyTitle: string
  emptyDescription: string
  art?: EmptyKind
}) {
  const [query, setQuery] = React.useState("")
  const needle = query.trim().toLowerCase()
  const shown = needle
    ? people.filter((person) => `${person.name} ${person.detail}`.toLowerCase().includes(needle))
    : people

  if (loading) return <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">Loading contacts…</p>
  if (failed) return <p className="rounded-2xl border border-border bg-card px-4 py-8 text-[13px] text-muted-foreground">Contacts could not be loaded.</p>
  if (people.length === 0) return <EmptyState art={art} title={emptyTitle} description={emptyDescription} />

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name" aria-label="Search contacts" className="pl-9" />
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="px-4 py-8 text-[13px] text-muted-foreground">No contact matches that search.</p>
      ) : (
        <ul>
          {shown.map((person) => (
            <li key={person.id} className="border-b border-border last:border-b-0">
              <Link href={person.href} className="flex items-center gap-3 px-4 py-3 hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/70">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-[13px] font-medium text-primary" aria-hidden>
                  {(person.name.trim()[0] || "?").toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium text-foreground">{person.name}</span>
                  <span className="block truncate text-[12.5px] text-muted-foreground">{person.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function figure(loading: boolean, failed: boolean, value: React.ReactNode) {
  if (loading) return "…"
  if (failed) return "—"
  return value
}
