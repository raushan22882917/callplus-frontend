"use client"

import { getApiErrorMessage } from "@/lib/api/client"
import type { ReactNode, SelectHTMLAttributes } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { apiGetCustomers } from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"

import { PageTitle } from "@/components/app/page-header"
import { EmptyNotice } from "@/components/app/empty-state"
import { TabStrip } from "@/components/ui/tabs"
export const CARD =
  "bg-card border border-border rounded-lg"

export const SELECT_CLASS =
  "h-9 w-full rounded-md border border-stone-200 bg-card px-3 text-sm text-stone-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 disabled:opacity-50"

export function NativeSelect({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(SELECT_CLASS, className)} {...props} />
}

export function OperationsNav({ active }: { active: string }) {
  return (
    <TabStrip
      label="Business sections"
      active={active}
      items={[
        { id: "sla", label: "SLA", href: "/operations/sla" },
        { id: "appointments", label: "Appointments", href: "/operations/appointments" },
        { id: "follow-ups", label: "Follow-ups", href: "/operations/follow-ups" },
        { id: "collections", label: "Collections", href: "/operations/collections" },
      ]}
    />
  )
}

export function PageHeader({
  title,
  description,
  actions,
  active,
}: {
  title: string
  description: string
  actions?: ReactNode
  active: string
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <PageTitle title={title} description={description} />
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <OperationsNav active={active} />
    </div>
  )
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-14 gap-2 text-stone-500">
      <Spinner className="h-5 w-5 animate-spin" />
      <span className="text-xs">{label}</span>
    </div>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <EmptyNotice title={title} hint={hint} />
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center gap-2">
      <AlertCircle className="h-6 w-6 text-red-500" />
      <p className="text-xs text-red-600 max-w-md">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="text-xs underline text-stone-600">
          Retry
        </button>
      )}
    </div>
  )
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className={cn(CARD, "p-4")}>
      <span className="text-[11px] text-stone-400 font-medium">{label}</span>
      <p className={cn("mt-2 text-2xl font-bold text-stone-900", tone)}>{value}</p>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-stone-700">{label}</label>
      {children}
    </div>
  )
}

export function CustomerSelect({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const query = useQuery({
    queryKey: ["customers", tenantId, "picker"],
    queryFn: () => apiGetCustomers(200, 0),
    enabled: !!tenantId,
  })
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)} disabled={query.isLoading}>
      <option value="">{query.isLoading ? "Loading customers..." : "Select a customer"}</option>
      {(query.data ?? []).map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
          {c.phone ? ` (${c.phone})` : ""}
        </option>
      ))}
    </NativeSelect>
  )
}

export function errorText(err: unknown, fallback = "Something went wrong. Please try again."): string {
  return getApiErrorMessage(err, fallback)
}

export function formatCountdown(seconds: number | null): string {
  if (seconds === null) return "stopped"
  const abs = Math.abs(seconds)
  const d = Math.floor(abs / 86400)
  const h = Math.floor((abs % 86400) / 3600)
  const m = Math.floor((abs % 3600) / 60)
  const text = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`
  return seconds < 0 ? `${text} overdue` : `${text} left`
}

export function toLocalInputValue(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function toDateInputValue(d: Date): string {
  return toLocalInputValue(d).slice(0, 10)
}
