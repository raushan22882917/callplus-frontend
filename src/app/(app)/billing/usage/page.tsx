"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { AlertTriangle, CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  USAGE_METRICS,
  apiCreatePricingPlan,
  apiDeletePricingPlan,
  apiGetUsageSummary,
  apiListPricingPlans,
  apiRecordUsageEvent,
  apiUpdatePricingPlan,
  type PricingPlan,
  type PricingPlanInput,
  type UsageMetric,
} from "@/lib/api/platform"
import { useAuthStore } from "@/lib/stores/auth-store"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

import { PageTitle } from "@/components/app/page-header"
function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${currency} ${value.toFixed(2)}`
  }
}

function currentMonth() {
  const d = new Date()
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

interface PlanForm {
  name: string
  currency: string
  base_fee: string
  is_active: boolean
  rates: Record<string, string>
  limits: Record<string, string>
}

const emptyForm = (): PlanForm => ({ name: "", currency: "INR", base_fee: "0", is_active: true, rates: {}, limits: {} })

function toInput(form: PlanForm): PricingPlanInput {
  const num = (m: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(m)
        .filter(([, v]) => v.trim() !== "")
        .map(([k, v]) => [k, parseFloat(v)])
    ) as Partial<Record<UsageMetric, number>>
  return {
    name: form.name.trim(),
    currency: form.currency.toUpperCase(),
    base_fee: parseFloat(form.base_fee) || 0,
    is_active: form.is_active,
    rates: num(form.rates),
    limits: num(form.limits),
  }
}

export default function UsagePage() {
  const qc = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const [month, setMonth] = useState(currentMonth())
  const [editing, setEditing] = useState<PricingPlan | "new" | null>(null)
  const [form, setForm] = useState<PlanForm>(emptyForm())
  const [eventMetric, setEventMetric] = useState<UsageMetric>("sms")
  const [eventQty, setEventQty] = useState("")

  const usage = useQuery({ queryKey: ["platform-usage", month], queryFn: () => apiGetUsageSummary(month) })
  const plans = useQuery({ queryKey: ["pricing-plans"], queryFn: apiListPricingPlans })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["platform-usage"] })
    qc.invalidateQueries({ queryKey: ["pricing-plans"] })
  }
  const save = useMutation({
    mutationFn: () =>
      editing && editing !== "new"
        ? apiUpdatePricingPlan(editing.id, toInput(form))
        : apiCreatePricingPlan(toInput(form)),
    onSuccess: () => {
      toast.success("Pricing plan saved")
      setEditing(null)
      refresh()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: apiDeletePricingPlan,
    onSuccess: () => {
      toast.success("Plan deleted")
      refresh()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const activate = useMutation({
    mutationFn: (id: string) => apiUpdatePricingPlan(id, { is_active: true }),
    onSuccess: refresh,
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })
  const record = useMutation({
    mutationFn: () => apiRecordUsageEvent(eventMetric, parseFloat(eventQty)),
    onSuccess: () => {
      toast.success("Usage recorded")
      setEventQty("")
      refresh()
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  const openEditor = (plan: PricingPlan | "new") => {
    setEditing(plan)
    if (plan === "new") return setForm(emptyForm())
    setForm({
      name: plan.name,
      currency: plan.currency,
      base_fee: String(plan.base_fee),
      is_active: plan.is_active,
      rates: Object.fromEntries(Object.entries(plan.rates).map(([k, v]) => [k, String(v)])),
      limits: Object.fromEntries(Object.entries(plan.limits).map(([k, v]) => [k, String(v)])),
    })
  }

  const u = usage.data
  const overLimit = u?.lines.filter((l) => l.over_limit) ?? []

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1"><PageTitle back={{ href: "/billing", label: "Billing" }} title="Usage and cost" description={<>Itemized estimate from your calls, messages and recorded usage.</>} /></div>
        <div className="space-y-1">
          <Label htmlFor="usage-month" className="text-xs">
            Month
          </Label>
          <Input id="usage-month" type="month" value={month} max={currentMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-40" />
        </div>
      </div>

      {usage.isLoading && <Skeleton className="h-64 w-full" />}
      {usage.isError && (
        <Card>
          <CardContent className="p-4 text-sm text-destructive">{getApiErrorMessage(usage.error)}</CardContent>
        </Card>
      )}

      {u && (
        <>
          {overLimit.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-500" />
              <span>Over plan limit: {overLimit.map((l) => l.label).join(", ")}.</span>
            </div>
          )}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{u.month} estimate</CardTitle>
                  <CardDescription>
                    {u.plan_name ? `Rates from plan "${u.plan_name}".` : "No active pricing plan: indicative default rates are applied."}
                  </CardDescription>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-semibold tabular-nums">{money(u.estimated_total, u.currency)}</div>
                  <div className="text-xs text-muted-foreground">estimated total</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Item</th>
                    <th className="py-2 pr-4 text-right font-medium">Quantity</th>
                    <th className="py-2 pr-4 text-right font-medium">Rate</th>
                    <th className="py-2 pr-4 text-right font-medium">Limit</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {u.lines.map((l) => (
                    <tr key={l.metric} className="border-b last:border-0">
                      <td className="py-2 pr-4">{l.label}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {l.quantity.toLocaleString()} {l.unit}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{money(l.rate, u.currency)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {l.limit == null ? "—" : l.limit.toLocaleString()}
                        {l.over_limit && <Badge variant="warning" className="ml-2">over</Badge>}
                      </td>
                      <td className="py-2 text-right tabular-nums">{money(l.amount, u.currency)}</td>
                    </tr>
                  ))}
                  {u.base_fee > 0 && (
                    <tr className="border-b">
                      <td className="py-2 pr-4">Base fee</td>
                      <td colSpan={3} />
                      <td className="py-2 text-right tabular-nums">{money(u.base_fee, u.currency)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted-foreground">
                AI minutes are counted when the call uses CallPlus&apos;s Sarvam. Your own Sarvam key is not charged here.
                WhatsApp messages are counted from messages. SMS and storage come from recorded usage events. This is
                an estimate, not an invoice.
              </p>
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Pricing plans</CardTitle>
              <CardDescription>Per-unit rates and monthly limits used for the estimate. One plan is active at a time.</CardDescription>
            </div>
            {canManage && (
              <Button size="sm" onClick={() => openEditor("new")}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> New plan
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {plans.isLoading && <Skeleton className="h-16 w-full" />}
          {plans.isError && <p className="text-sm text-destructive">{getApiErrorMessage(plans.error)}</p>}
          {plans.data?.length === 0 && <p className="text-sm text-muted-foreground">No pricing plans yet. Default rates apply.</p>}
          {plans.data?.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {p.name}
                  {p.is_active && (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> Active
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.currency} · base {p.base_fee} ·{" "}
                  {Object.entries(p.rates).map(([k, v]) => `${k}: ${v}`).join(", ") || "no rates"}
                </div>
              </div>
              {canManage && (
                <div className="flex gap-1">
                  {!p.is_active && (
                    <Button size="sm" variant="outline" onClick={() => activate.mutate(p.id)} disabled={activate.isPending}>
                      Activate
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => openEditor(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${p.name}`} disabled={p.is_active || remove.isPending} onClick={() => remove.mutate(p.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record usage</CardTitle>
            <CardDescription>Log SMS or storage consumed (bytes), or adjust any metric (negative values allowed).</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ev-metric">Metric</Label>
              <select
                id="ev-metric"
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                value={eventMetric}
                onChange={(e) => setEventMetric(e.target.value as UsageMetric)}
              >
                {USAGE_METRICS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-qty">{eventMetric === "storage_bytes" ? "Bytes" : "Quantity"}</Label>
              <Input id="ev-qty" type="number" value={eventQty} onChange={(e) => setEventQty(e.target.value)} className="w-40" />
            </div>
            <Button onClick={() => record.mutate()} disabled={!eventQty || Number.isNaN(parseFloat(eventQty)) || record.isPending}>
              {record.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
              Record
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "New pricing plan" : "Edit pricing plan"}</DialogTitle>
            <DialogDescription>Rates are per unit in the plan currency; storage is per GB. Leave a limit blank for unlimited.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="pp-name">Name</Label>
                <Input id="pp-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pp-cur">Currency</Label>
                <Input id="pp-cur" maxLength={3} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pp-base">Base fee</Label>
              <Input id="pp-base" type="number" min={0} value={form.base_fee} onChange={(e) => setForm({ ...form, base_fee: e.target.value })} />
            </div>
            <div className="space-y-2">
              <div className="grid grid-cols-[1fr_6rem_6rem] gap-2 text-xs text-muted-foreground">
                <span>Metric</span>
                <span>Rate</span>
                <span>Limit</span>
              </div>
              {USAGE_METRICS.map((m) => (
                <div key={m.value} className="grid grid-cols-[1fr_6rem_6rem] items-center gap-2">
                  <span className="text-sm">{m.label}</span>
                  <Input
                    aria-label={`${m.label} rate`}
                    type="number"
                    min={0}
                    step="any"
                    value={form.rates[m.value] ?? ""}
                    onChange={(e) => setForm({ ...form, rates: { ...form.rates, [m.value]: e.target.value } })}
                  />
                  <Input
                    aria-label={`${m.label} limit`}
                    type="number"
                    min={0}
                    step="any"
                    value={form.limits[m.value] ?? ""}
                    onChange={(e) => setForm({ ...form, limits: { ...form.limits, [m.value]: e.target.value } })}
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Switch id="pp-active" checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} aria-label="Active" />
              <Label htmlFor="pp-active">Make this the active plan</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} disabled={!form.name.trim() || save.isPending}>
              {save.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
              Save plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
