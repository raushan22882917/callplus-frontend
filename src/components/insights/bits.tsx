"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getApiErrorMessage } from "@/lib/api/client"
import { cn } from "@/lib/utils"

import { EmptyNotice } from "@/components/app/empty-state"
export const CHART_TOOLTIP_STYLE = {
  backgroundColor: "var(--card)",
  borderColor: "var(--border)",
  borderRadius: "8px",
  color: "var(--card-foreground)",
  fontSize: 12,
}

export function pct(value: number | null | undefined): string {
  return value == null ? "-" : `${Math.round(value * 100)}%`
}

export function scoreColor(score: number | null): string {
  if (score == null) return "text-muted-foreground"
  return score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600"
}

export function ScoreValue({ value, className }: { value: number | null; className?: string }) {
  return <span className={cn("font-semibold tabular-nums", scoreColor(value), className)}>{value ?? "-"}</span>
}

export function LevelBadge({ level }: { level: string }) {
  return <Badge variant={level === "high" ? "destructive" : level === "medium" ? "warning" : "success"}>{level}</Badge>
}

export function SeverityBadge({ severity }: { severity: string }) {
  return <Badge variant={severity === "critical" ? "destructive" : severity === "major" ? "warning" : "secondary"}>{severity}</Badge>
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  )
}

export function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** Renders loading / error / empty states around a react-query result. */
export function QueryState<T>({
  query,
  isEmpty,
  emptyText,
  children,
  height = "h-40",
}: {
  query: { isLoading: boolean; isError: boolean; error: unknown; data: T | undefined }
  isEmpty?: (data: T) => boolean
  emptyText: string
  children: (data: T) => React.ReactNode
  height?: string
}) {
  if (query.isLoading) return <Skeleton className={cn("w-full", height)} />
  if (query.isError)
    return (
      <p role="alert" className="py-6 text-center text-sm text-destructive">
        {getApiErrorMessage(query.error, "Could not load this data")}
      </p>
    )
  if (query.data === undefined || (isEmpty && isEmpty(query.data)))
    return emptyText ? <EmptyNotice title={emptyText} className="py-8" /> : null
  return <>{children(query.data)}</>
}
