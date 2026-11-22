"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Activity, CheckCircle2, Crown, Server, ShieldAlert, XCircle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiAdminClaim,
  apiAdminHealth,
  apiAdminMe,
  apiAdminSetTenantStatus,
  apiAdminTenantDetail,
  apiAdminListTenants,
  type AdminHealth,
  type AdminTenantRow,
} from "@/lib/api/platform"
import { formatDate } from "@/lib/utils"
import { Badge, StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { SetupStatusPanel } from "@/components/admin/setup-status-panel"
import { PlanDialog } from "@/components/admin/plan-dialog"
import { PhoneNumbersPanel } from "@/components/admin/phone-numbers-panel"

function money(v: number, c: string) {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(v)
  } catch {
    return `${c} ${v.toFixed(2)}`
  }
}

function HealthRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-destructive" />}
        {label}
      </div>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </div>
  )
}

function HealthPanel() {
  const q = useQuery<AdminHealth>({ queryKey: ["admin-health"], queryFn: apiAdminHealth, refetchInterval: 30_000 })
  const h = q.data
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Server className="h-4 w-4" /> System health
            </CardTitle>
            <CardDescription>{h ? `v${h.version} · ${h.environment}` : "Database, Redis and Celery workers"}</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
            {q.isFetching && <Spinner className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-3">
        {q.isLoading && <Skeleton className="h-12 w-full sm:col-span-3" />}
        {q.isError && <p className="text-sm text-destructive sm:col-span-3">{getApiErrorMessage(q.error)}</p>}
        {h && (
          <>
            <HealthRow label="Database" ok={h.database.ok} detail={h.database.ok ? `${h.database.latency_ms} ms` : (h.database.error ?? "down")} />
            <HealthRow label="Redis" ok={h.redis.ok} detail={h.redis.ok ? `${h.redis.latency_ms} ms` : (h.redis.error ?? "down")} />
            <HealthRow
              label="Celery"
              ok={h.celery.ok}
              detail={h.celery.ok ? `${h.celery.workers.length} worker(s)` : (h.celery.error ?? "no workers responded")}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

function TenantDetailDialog({ tenantId, onClose }: { tenantId: string | null; onClose: () => void }) {
  const q = useQuery({
    queryKey: ["admin-tenant", tenantId],
    queryFn: () => apiAdminTenantDetail(tenantId as string),
    enabled: !!tenantId,
  })
  const d = q.data
  return (
    <Dialog open={!!tenantId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{d?.name ?? "Tenant"}</DialogTitle>
          <DialogDescription>{d ? `${d.slug} · created ${formatDate(d.created_at)}` : "Loading..."}</DialogDescription>
        </DialogHeader>
        {q.isLoading && <Skeleton className="h-40 w-full" />}
        {q.isError && <p className="text-sm text-destructive">{getApiErrorMessage(q.error)}</p>}
        {d && (
          <div className="space-y-5 text-sm">
            <section>
              <h3 className="mb-2 font-medium">Usage this month ({d.usage.month})</h3>
              <ul className="space-y-1">
                {d.usage.lines.map((l) => (
                  <li key={l.metric} className="flex justify-between">
                    <span className="text-muted-foreground">{l.label}</span>
                    <span className="tabular-nums">
                      {l.quantity.toLocaleString()} {l.unit} · {money(l.amount, d.usage.currency)}
                    </span>
                  </li>
                ))}
                <li className="flex justify-between border-t pt-1 font-medium">
                  <span>Estimated total</span>
                  <span>{money(d.usage.estimated_total, d.usage.currency)}</span>
                </li>
              </ul>
            </section>
            <section>
              <h3 className="mb-2 font-medium">Users ({d.user_list.length})</h3>
              <ul className="space-y-1">
                {d.user_list.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {u.full_name} <span className="text-muted-foreground">{u.email}</span>
                    </span>
                    <Badge variant={u.is_active ? "secondary" : "destructive"}>{u.role}</Badge>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3 className="mb-2 font-medium">Phone numbers ({d.number_list.length})</h3>
              {d.number_list.length === 0 ? (
                <p className="text-muted-foreground">None assigned.</p>
              ) : (
                <ul className="space-y-1 font-mono text-xs">
                  {d.number_list.map((n) => (
                    <li key={n.id}>
                      {n.e164_number} <span className="text-muted-foreground">({n.provider})</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function AdminPage() {
  const qc = useQueryClient()
  const me = useQuery({ queryKey: ["admin-me"], queryFn: apiAdminMe })
  const [search, setSearch] = useState("")
  const [detailId, setDetailId] = useState<string | null>(null)
  const [statusChange, setStatusChange] = useState<{ tenant: AdminTenantRow; action: "suspend" | "activate" } | null>(null)
  const [reason, setReason] = useState("")
  const [planFor, setPlanFor] = useState<AdminTenantRow | null>(null)

  const isAdmin = me.data?.is_platform_admin === true
  const tenants = useQuery({
    queryKey: ["admin-tenants", search],
    queryFn: () => apiAdminListTenants({ q: search || undefined }),
    enabled: isAdmin,
  })
  const change = useMutation({
    mutationFn: () => apiAdminSetTenantStatus(statusChange!.tenant.id, statusChange!.action, reason),
    onSuccess: (t) => {
      toast.success(`${t.name} is now ${t.status}`)
      setStatusChange(null)
      setReason("")
      qc.invalidateQueries({ queryKey: ["admin-tenants"] })
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  })

  const claim = useMutation({
    mutationFn: apiAdminClaim,
    onSuccess: () => {
      toast.success("You now control the platform")
      qc.invalidateQueries({ queryKey: ["admin-me"] })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Could not take control")),
  })

  if (me.isLoading) return <div className="p-6"><Skeleton className="h-40 w-full" /></div>
  if (!isAdmin && me.data?.claim_open) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <Crown className="h-10 w-10 text-amber-500" />
        <h1 className="text-lg font-semibold">Nobody controls this platform yet</h1>
        <p className="text-sm text-muted-foreground">
          Take control to manage every workspace, plans and system setup. This is offered once; after that, existing platform admins add others.
        </p>
        <Button onClick={() => claim.mutate()} disabled={claim.isPending}>
          {claim.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
          Take control
        </Button>
      </div>
    )
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 p-10 text-center">
        <ShieldAlert className="h-10 w-10 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Platform administrators only</h1>
        <p className="text-sm text-muted-foreground">
          {me.isError ? getApiErrorMessage(me.error) : "Your account does not have access to the super-admin panel."}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Activity className="h-6 w-6" /> Platform admin
        </h1>
        <p className="text-sm text-muted-foreground">All workspaces, their usage this month, CallPlus phone numbers and system health. Actions here are audit-logged.</p>
      </div>

      <HealthPanel />

      <SetupStatusPanel />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Tenants</CardTitle>
              <CardDescription>Calls and cost are for the current month (UTC).</CardDescription>
            </div>
            <Input placeholder="Search name or slug" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" aria-label="Search tenants" />
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {tenants.isLoading && <Skeleton className="h-40 w-full" />}
          {tenants.isError && <p className="text-sm text-destructive">{getApiErrorMessage(tenants.error)}</p>}
          {tenants.data?.length === 0 && <p className="text-sm text-muted-foreground">No tenants match.</p>}
          {tenants.data && tenants.data.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Tenant</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Plan</th>
                  <th className="py-2 pr-3 text-right font-medium">Users</th>
                  <th className="py-2 pr-3 text-right font-medium">Numbers</th>
                  <th className="py-2 pr-3 text-right font-medium">Calls</th>
                  <th className="py-2 pr-3 text-right font-medium">Cost</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tenants.data.map((t) => (
                  <tr key={t.id} className="border-b last:border-0">
                    <td className="py-2 pr-3">
                      <button className="text-left font-medium hover:underline" onClick={() => setDetailId(t.id)}>
                        {t.name}
                      </button>
                      <div className="text-xs text-muted-foreground">{t.slug}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="py-2 pr-3">
                      <button
                        className="rounded-full border px-2 py-0.5 text-xs capitalize hover:bg-foreground/[0.05]"
                        onClick={() => setPlanFor(t)}
                        aria-label={`Change plan for ${t.name}`}
                      >
                        {t.plan_tier ?? "legacy"}
                      </button>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{t.users}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{t.phone_numbers}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{t.calls_month}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{money(t.usage_cost_month, t.currency)}</td>
                    <td className="py-2 text-right">
                      {t.status === "suspended" || t.status === "cancelled" ? (
                        <Button size="sm" variant="outline" onClick={() => setStatusChange({ tenant: t, action: "activate" })}>
                          Activate
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setStatusChange({ tenant: t, action: "suspend" })}>
                          Suspend
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <PhoneNumbersPanel />

      <TenantDetailDialog tenantId={detailId} onClose={() => setDetailId(null)} />
      <PlanDialog tenant={planFor} onClose={() => setPlanFor(null)} />

      <Dialog open={!!statusChange} onOpenChange={(o) => !o && setStatusChange(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {statusChange?.action === "suspend" ? "Suspend" : "Activate"} {statusChange?.tenant.name}?
            </DialogTitle>
            <DialogDescription>
              {statusChange?.action === "suspend"
                ? "Members are signed out and API access stops immediately until the tenant is reactivated."
                : "Members regain access immediately."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="status-reason">Reason (audit log)</Label>
            <Input id="status-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setStatusChange(null)}>
              Cancel
            </Button>
            <Button variant={statusChange?.action === "suspend" ? "destructive" : "default"} onClick={() => change.mutate()} disabled={change.isPending}>
              {change.isPending && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
