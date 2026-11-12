"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import { PLAN_TIERS, apiAdminSetPlan, apiAdminTenantDetail, type AdminTenantRow } from "@/lib/api/platform"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

const selectClass =
  "h-9 w-full rounded-md border border-input bg-card px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"

/** Moves a workspace to a plan and grants extras. Tenants can never change their own entitlements. */
export function PlanDialog({ tenant, onClose }: { tenant: AdminTenantRow | null; onClose: () => void }) {
  return (
    <Dialog open={!!tenant} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {tenant && <PlanForm key={tenant.id} tenant={tenant} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function PlanForm({ tenant, onClose }: { tenant: AdminTenantRow; onClose: () => void }) {
  const qc = useQueryClient()
  // The server replaces overrides entirely, so start from what the workspace already has.
  const detail = useQuery({ queryKey: ["admin-tenant", tenant.id], queryFn: () => apiAdminTenantDetail(tenant.id) })
  const [tier, setTier] = useState(tenant.plan_tier && tenant.plan_tier !== "legacy" ? tenant.plan_tier : "free")
  const [bonus, setBonus] = useState<string | null>(null)
  const [overage, setOverage] = useState<boolean | null>(null)
  const [reason, setReason] = useState("")

  const existing = detail.data?.plan_overrides ?? {}
  const bonusValue = bonus ?? String(existing.bonus_minutes ?? "")
  const overageValue = overage ?? existing.allow_overage === true
  const bonusNum = bonusValue.trim() === "" ? 0 : Number(bonusValue)
  const bonusOk = Number.isInteger(bonusNum) && bonusNum >= 0 && bonusNum <= 10_000_000
  const others = Object.entries(existing).filter(([k]) => k !== "bonus_minutes" && k !== "allow_overage")

  const save = useMutation({
    mutationFn: () => {
      const overrides: Record<string, number | boolean> = { ...existing }
      delete overrides.bonus_minutes
      delete overrides.allow_overage
      if (bonusNum > 0) overrides.bonus_minutes = bonusNum
      if (overageValue) overrides.allow_overage = true
      return apiAdminSetPlan(tenant.id, { tier, overrides, reason: reason.trim() || undefined })
    },
    onSuccess: (t) => {
      toast.success(`${t.name} is now on ${t.plan_tier}`)
      qc.invalidateQueries({ queryKey: ["admin-tenants"] })
      qc.invalidateQueries({ queryKey: ["admin-tenant", tenant.id] })
      onClose()
    },
    onError: (e) => toast.error(getApiErrorMessage(e, "Could not change the plan")),
  })

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (bonusOk && !detail.isLoading) save.mutate()
      }}
    >
      <DialogHeader>
        <DialogTitle>Change plan for {tenant.name}</DialogTitle>
        <DialogDescription>The change applies immediately and is recorded in the audit log.</DialogDescription>
      </DialogHeader>

      {detail.isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="plan-tier">Plan</Label>
            <select id="plan-tier" value={tier} onChange={(e) => setTier(e.target.value)} className={selectClass}>
              {PLAN_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-bonus">Bonus AI minutes</Label>
            <Input
              id="plan-bonus"
              type="number"
              min={0}
              value={bonusValue}
              onChange={(e) => setBonus(e.target.value)}
              placeholder="0"
              aria-invalid={!bonusOk}
            />
            <p className="text-[11px] text-muted-foreground">Added on top of the plan&apos;s monthly minutes.</p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <Label htmlFor="plan-overage" className="text-sm">Allow overage</Label>
              <p className="text-[11px] text-muted-foreground">Keep calls running past the allowance and bill the extra.</p>
            </div>
            <Switch id="plan-overage" checked={overageValue} onCheckedChange={setOverage} />
          </div>
          {others.length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Kept as they are: {others.map(([k, v]) => `${k.replace(/_/g, " ")} ${String(v)}`).join(", ")}.
            </p>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="plan-reason">Reason (audit log)</Label>
            <Input id="plan-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </div>
        </>
      )}

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={!bonusOk || detail.isLoading || save.isPending}>
          {save.isPending ? "Saving..." : "Save plan"}
        </Button>
      </DialogFooter>
    </form>
  )
}
