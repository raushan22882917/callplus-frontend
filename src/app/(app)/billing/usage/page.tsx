"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Activity, AlertTriangle, CheckCircle2, Pencil, PieChart as PieIcon, Plus, Trash2, TrendingUp } from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  USAGE_METRICS,
  apiCreatePricingPlan,
  apiDeletePricingPlan,
  apiGetUsageSummary,
  apiListPricingPlans,
  apiUpdatePricingPlan,
  type PricingPlan,
  type PricingPlanInput,
  type UsageMetric,
} from "@/lib/api/platform"
import { apiGetWalletUsage, apiListWalletTransactions } from "@/lib/api/wallet"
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
import { cn, formatMoney } from "@/lib/utils"

const CHART_COLORS = ["#3b8bff", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"]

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

/** Clean SVG circular ring gauge for quota / limit utilization. */
function UsageRing({
  label,
  value,
  limit,
  unit,
  color,
  over,
}: {
  label: string
  value: number
  limit: number | null
  unit: string
  color: string
  over?: boolean
}) {
  const pct = limit && limit > 0 ? Math.min(100, Math.round((value / limit) * 100)) : value > 0 ? 100 : 0
  const r = 28
  const c = 2 * Math.PI * r
  const offset = c - (pct / 100) * c
  const stroke = over ? "#ef4444" : pct >= 85 ? "#f59e0b" : color

  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-muted/25 p-3.5">
      <div className="relative grid h-16 w-16 shrink-0 place-items-center">
        <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68" aria-hidden>
          <circle cx="34" cy="34" r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-border" />
          <circle
            cx="34"
            cy="34"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute text-[11px] font-semibold tabular-nums text-foreground">
          {limit ? `${pct}%` : value > 0 ? "Active" : "0"}
        </span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {value.toLocaleString("en-IN")} {unit}
          {limit != null ? ` / ${limit.toLocaleString("en-IN")}` : " (unlimited)"}
        </p>
      </div>
    </div>
  )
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
        .map(([k, v]) => [k, parseFloat(v)]),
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

  const usage = useQuery({ queryKey: ["platform-usage", month], queryFn: () => apiGetUsageSummary(month) })
  const plans = useQuery({ queryKey: ["pricing-plans"], queryFn: apiListPricingPlans })
  const walletUsage = useQuery({ queryKey: ["wallet-usage"], queryFn: apiGetWalletUsage, enabled: canManage, retry: false })
  const txs = useQuery({ queryKey: ["wallet-transactions"], queryFn: () => apiListWalletTransactions(60), enabled: canManage, retry: false })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["platform-usage"] })
    qc.invalidateQueries({ queryKey: ["pricing-plans"] })
    qc.invalidateQueries({ queryKey: ["wallet-usage"] })
  }
  const save = useMutation({
    mutationFn: () =>
      editing && editing !== "new" ? apiUpdatePricingPlan(editing.id, toInput(form)) : apiCreatePricingPlan(toInput(form)),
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

  // Real data series for Donut Ring, Bar Chart, and Daily Spend Graph
  const ringData = useMemo(() => {
    if (!u) return []
    const items = u.lines
      .filter((l) => l.amount > 0)
      .map((l, i) => ({
        name: l.label,
        value: Number(l.amount.toFixed(2)),
        color: CHART_COLORS[i % CHART_COLORS.length],
      }))
    if (u.base_fee > 0) {
      items.push({ name: "Base fee", value: Number(u.base_fee.toFixed(2)), color: CHART_COLORS[items.length % CHART_COLORS.length] })
    }
    return items
  }, [u])

  const barData = useMemo(() => {
    if (!u) return []
    return u.lines.map((l, i) => ({
      name: l.label.replace(" minutes", "").replace(" messages", ""),
      amount: Number(l.amount.toFixed(2)),
      quantity: l.quantity,
      unit: l.unit,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }))
  }, [u])

  const trendData = useMemo(() => {
    const rows = txs.data ?? []
    const byDay = new Map<string, { day: string; spend: number; topup: number }>()
    for (const t of rows) {
      const day = new Date(t.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
      const cur = byDay.get(day) ?? { day, spend: 0, topup: 0 }
      const rupees = Math.abs(t.amount_paise) / 100
      if (t.amount_paise < 0) cur.spend += rupees
      else cur.topup += rupees
      byDay.set(day, cur)
    }
    return Array.from(byDay.values()).reverse().slice(-14)
  }, [txs.data])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PageTitle
            back={{ href: "/billing", label: "Billing" }}
            title="Usage and pricing"
            description={<>Real usage metrics, spend breakdown rings, and active pricing plans.</>}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="usage-month" className="text-xs">
            Month
          </Label>
          <Input
            id="usage-month"
            type="month"
            value={month}
            max={currentMonth()}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="w-40"
          />
        </div>
      </div>

      {usage.isLoading && <Skeleton className="h-64 w-full rounded-2xl" />}
      {usage.isError && (
        <Card>
          <CardContent className="p-4 text-sm text-destructive">{getApiErrorMessage(usage.error)}</CardContent>
        </Card>
      )}

      {u && (
        <>
          {overLimit.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Over plan limit: {overLimit.map((l) => l.label).join(", ")}.</span>
            </div>
          )}

          {/* Ring Utilization Gauges */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {u.lines.slice(0, 4).map((l, i) => (
              <UsageRing
                key={l.metric}
                label={l.label}
                value={l.quantity}
                limit={l.limit}
                unit={l.unit}
                color={CHART_COLORS[i % CHART_COLORS.length]}
                over={l.over_limit}
              />
            ))}
          </div>

          {/* Ring Chart + Bar Graph */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <PieIcon className="h-4 w-4 text-primary" /> Spend share ({u.month})
                </CardTitle>
                <CardDescription>
                  {u.plan_name ? `Plan: ${u.plan_name}` : "Indicative PAYG rates"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative h-56 w-full">
                  {ringData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={ringData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={58}
                          outerRadius={82}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {ringData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) => money(Number(val ?? 0), u.currency)}
                          contentStyle={{
                            backgroundColor: "var(--popover)",
                            borderColor: "var(--border)",
                            borderRadius: "10px",
                            color: "var(--popover-foreground)",
                            fontSize: "12px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="grid h-full place-items-center">
                      <div className="grid h-40 w-40 place-items-center rounded-full border-[12px] border-muted" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Est. total</span>
                    <span className="text-lg font-semibold tabular-nums text-foreground">
                      {money(u.estimated_total, u.currency)}
                    </span>
                  </div>
                </div>
                {ringData.length > 0 ? (
                  <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    {ringData.map((entry) => (
                      <li key={entry.name} className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                          <span className="truncate">{entry.name}</span>
                        </span>
                        <span className="shrink-0 tabular-nums font-medium text-foreground">
                          {money(entry.value, u.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-center text-xs text-muted-foreground">No billed usage recorded in {u.month} yet.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-emerald-500" /> Cost &amp; volume by channel
                </CardTitle>
                <CardDescription>Real usage amounts across calls, WhatsApp, SMS, and storage.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(val) => money(Number(val ?? 0), u.currency)}
                        contentStyle={{
                          backgroundColor: "var(--popover)",
                          borderColor: "var(--border)",
                          borderRadius: "10px",
                          color: "var(--popover-foreground)",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                        {barData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Daily Wallet Activity Graph (when transactions exist) + Live Wallet Period Usage */}
          {(trendData.length > 0 || walletUsage.data) && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)]">
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4 text-primary" /> Wallet activity timeline
                  </CardTitle>
                  <CardDescription>Daily wallet spend vs. top-ups from your live ledger.</CardDescription>
                </CardHeader>
                <CardContent>
                  {trendData.length > 0 ? (
                    <div className="h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                          <defs>
                            <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b8bff" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#3b8bff" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="topupFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                          <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            formatter={(val) => `₹${Number(val ?? 0).toFixed(2)}`}
                            contentStyle={{
                              backgroundColor: "var(--popover)",
                              borderColor: "var(--border)",
                              borderRadius: "10px",
                              color: "var(--popover-foreground)",
                              fontSize: "12px",
                            }}
                          />
                          <Area type="monotone" dataKey="spend" name="Spend" stroke="#3b8bff" fill="url(#spendFill)" strokeWidth={2} />
                          <Area type="monotone" dataKey="topup" name="Top-ups" stroke="#10b981" fill="url(#topupFill)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-xs text-muted-foreground">
                      Daily spend graph appears here once calls or messages use wallet credits.
                    </p>
                  )}
                </CardContent>
              </Card>

              {walletUsage.data && (
                <Card className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">Wallet service usage</CardTitle>
                        <CardDescription>
                          Since {new Date(walletUsage.data.period_start).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </CardDescription>
                      </div>
                      <span className="text-lg font-semibold tabular-nums text-foreground">
                        {formatMoney(walletUsage.data.total_paise)}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="divide-y divide-border/70 text-sm">
                      {walletUsage.data.services.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div>
                            <p className="font-medium text-foreground">{s.label}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {s.units.toLocaleString("en-IN")} {s.unit}
                              {s.units === 1 ? "" : "s"}
                            </p>
                          </div>
                          <span className="tabular-nums font-medium text-foreground">{formatMoney(s.paise)}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Itemized Table */}
          <Card className="border-border bg-card">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{u.month} itemized estimate</CardTitle>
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
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Item</th>
                    <th className="py-2 pr-4 text-right font-medium">Quantity</th>
                    <th className="py-2 pr-4 text-right font-medium">Rate</th>
                    <th className="py-2 pr-4 text-right font-medium">Limit</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {u.lines.map((l) => (
                    <tr key={l.metric} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 pr-4 font-medium text-foreground">{l.label}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-muted-foreground">
                        {l.quantity.toLocaleString()} {l.unit}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-muted-foreground">{money(l.rate, u.currency)}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums text-muted-foreground">
                        {l.limit == null ? "—" : l.limit.toLocaleString()}
                        {l.over_limit && <Badge variant="warning" className="ml-2">over</Badge>}
                      </td>
                      <td className="py-2.5 text-right tabular-nums font-medium text-foreground">{money(l.amount, u.currency)}</td>
                    </tr>
                  ))}
                  {u.base_fee > 0 && (
                    <tr className="border-b border-border/60">
                      <td className="py-2.5 pr-4 font-medium">Base fee</td>
                      <td colSpan={3} />
                      <td className="py-2.5 text-right tabular-nums font-medium">{money(u.base_fee, u.currency)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <p className="mt-3 text-xs text-muted-foreground">
                AI minutes are counted when the call uses CallPlus&apos;s Sarvam. Your own Sarvam key is not charged here.
                WhatsApp messages are counted from messages. SMS and storage come from recorded usage events. This is an
                estimate, not an invoice.
              </p>
            </CardContent>
          </Card>
        </>
      )}

      <Card className="border-border bg-card">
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
        <CardContent className="space-y-2.5">
          {plans.isLoading && <Skeleton className="h-16 w-full" />}
          {plans.isError && <p className="text-sm text-destructive">{getApiErrorMessage(plans.error)}</p>}
          {plans.data?.length === 0 && <p className="text-sm text-muted-foreground">No pricing plans yet. Default rates apply.</p>}
          {plans.data?.map((p) => (
            <div
              key={p.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3.5 transition-colors",
                p.is_active && "border-primary/40 bg-primary/5",
              )}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  {p.name}
                  {p.is_active && (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" /> Active
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.currency} · base {p.base_fee} ·{" "}
                  {Object.entries(p.rates)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(", ") || "no rates"}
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
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${p.name}`}
                    disabled={p.is_active || remove.isPending}
                    onClick={() => remove.mutate(p.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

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
