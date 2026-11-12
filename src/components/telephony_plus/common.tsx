"use client"

import * as React from "react"
import { AlertTriangle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { getApiErrorMessage } from "@/lib/api/client"

import { EmptyNotice } from "@/components/app/empty-state"
export const selectClass =
  "flex h-9 w-full rounded-md border border-stone-200 bg-card px-3 text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:opacity-50"

export function NativeSelect({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(selectClass, className)} {...props} />
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs text-stone-700">{label}</Label>
      {children}
      {hint && <p className="text-[11px] text-stone-500">{hint}</p>}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-foreground">{title}</h1>
        <p className="text-xs text-stone-500">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function ListState({
  isLoading,
  error,
  isEmpty,
  emptyTitle,
  emptyHint,
  children,
}: {
  isLoading: boolean
  error: unknown
  isEmpty: boolean
  emptyTitle: string
  emptyHint?: string
  children: React.ReactNode
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-14 text-stone-500">
        <Spinner className="h-5 w-5 animate-spin" />
        <span className="text-xs">Loading...</span>
      </div>
    )
  }
  if (error) {
    return (
      <div className="flex items-center justify-center gap-2 py-14 text-sm text-red-600">
        <AlertTriangle className="h-4 w-4" />
        {getApiErrorMessage(error, "Could not load data")}
      </div>
    )
  }
  if (isEmpty) return <EmptyNotice title={emptyTitle} hint={emptyHint} />
  return <>{children}</>
}

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <Card
      className={cn(
        "overflow-hidden border border-border bg-card ",
        className
      )}
    >
      {children}
    </Card>
  )
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <Panel className="p-4">
      <p className="text-[12px] font-medium text-stone-500">{label}</p>
      <p className="mt-1 font-mono text-[22px] font-semibold tracking-[-0.02em] text-foreground">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-stone-500">{hint}</p>}
    </Panel>
  )
}

/** "a, b\nc" -> ["a","b","c"] */
export function parseList(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export const E164 = /^\+[1-9]\d{6,14}$/

export function invalidNumbers(numbers: string[]): string[] {
  return numbers.filter((n) => !E164.test(n))
}

export const primaryBtn =
  "bg-primary hover:bg-primary/85 text-white text-xs"
