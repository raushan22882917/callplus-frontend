"use client"

import { useQuery } from "@tanstack/react-query"

import { apiGetCostBreakdown, apiGetCostControls, apiGetCostStatus, apiListCostAlerts } from "@/lib/api/cost-controls"
import { useAuthStore } from "@/lib/stores/auth-store"
import { Stat, QueryState } from "@/components/insights/bits"
import { AlertHistory, Breakdown } from "@/components/costs/breakdown"
import { BudgetMeter } from "@/components/costs/budget-meter"
import { LimitsForm } from "@/components/costs/limits-form"

import { PageTitle } from "@/components/app/page-header"
export default function CostsPage() {
  const canEdit = useAuthStore((s) => s.hasPermission("billing.manage"))
  const controls = useQuery({ queryKey: ["cost-controls"], queryFn: apiGetCostControls })
  const status = useQuery({ queryKey: ["cost-status"], queryFn: apiGetCostStatus })
  const breakdown = useQuery({ queryKey: ["cost-breakdown"], queryFn: () => apiGetCostBreakdown() })
  const alerts = useQuery({ queryKey: ["cost-alerts"], queryFn: () => apiListCostAlerts(20) })

  return (
    <div className="max-w-4xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/settings", label: "Settings" }} title="Costs and limits" description={<>See what you are spending, get warned before the budget runs out, and cap calls so nothing can run away.</>} /></div>

      <QueryState query={status} emptyText="No spend data yet." height="h-44">
        {(s) => (
          <div className="space-y-3">
            <BudgetMeter status={s} thresholds={controls.data?.alert_thresholds ?? [50, 80, 100]} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Stat
                label="Outbound calls today"
                value={s.daily_outbound_call_cap == null ? s.outbound_today : `${s.outbound_today} / ${s.daily_outbound_call_cap}`}
                hint={s.daily_outbound_call_cap == null ? "No daily limit" : "Daily limit"}
              />
              <Stat
                label="Outbound calls in progress"
                value={s.max_concurrent_outbound == null ? s.outbound_in_flight : `${s.outbound_in_flight} / ${s.max_concurrent_outbound}`}
                hint={s.max_concurrent_outbound == null ? "No limit at once" : "At-once limit"}
              />
            </div>
          </div>
        )}
      </QueryState>

      <QueryState query={controls} emptyText="Couldn't load your limits." height="h-96">
        {(c) => <LimitsForm key={JSON.stringify(c)} initial={c} status={status.data} canEdit={canEdit} />}
      </QueryState>

      <section aria-labelledby="where-heading" className="space-y-3">
        <h2 id="where-heading" className="text-lg font-semibold">
          Where the money went
        </h2>
        <QueryState query={breakdown} emptyText="No usage yet this month." height="h-64">
          {(b) => <Breakdown data={b} />}
        </QueryState>
      </section>

      <QueryState query={alerts} emptyText="" height="h-24">
        {(list) => <AlertHistory alerts={list} />}
      </QueryState>
    </div>
  )
}
