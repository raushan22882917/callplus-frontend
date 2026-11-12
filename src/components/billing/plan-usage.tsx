"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, ArrowRight, Check, Minus } from "lucide-react"
import { apiGetEntitlements } from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { EntitlementMeter, Entitlements } from "@/lib/types/api"

const unitLabel: Record<EntitlementMeter["unit"], string> = { min: "min", msg: "messages", count: "" }

function periodLabel(period: EntitlementMeter["period"]) {
  if (period === "month") return "this month"
  if (period === "lifetime") return "in total"
  return ""
}

function barColor(percent: number | null) {
  if (percent === null) return "bg-stone-300"
  if (percent >= 100) return "bg-red-500"
  if (percent >= 80) return "bg-amber-500"
  return "bg-emerald-500"
}

/** Entitlements, shared by the Billing panel and the banner. Only people who can manage billing may read them. */
export function useEntitlements() {
  const tenantId = useAuthStore((s) => s.currentTenant?.id)
  const canSee = useAuthStore((s) => s.hasPermission("billing.manage"))
  return useQuery({
    queryKey: ["billing-entitlements", tenantId],
    queryFn: apiGetEntitlements,
    enabled: !!tenantId && canSee,
    staleTime: 30_000,
  })
}

function minutesLeft(e: Entitlements) {
  return e.meters.find((m) => m.key === "ai_minutes")
}

/** The server sends "Ai agents" and "Api keys"; say them properly. */
function tidy(label: string) {
  return label.replace(/\bAi\b/g, "AI").replace(/\bApi\b/g, "API").replace(/\bSms\b/g, "SMS")
}

function Meter({ meter }: { meter: EntitlementMeter }) {
  const unlimited = meter.limit === null
  const period = periodLabel(meter.period)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="font-medium text-stone-800">
          {tidy(meter.label)}
          {period ? <span className="ml-1.5 font-normal text-stone-400">{period}</span> : null}
        </span>
        <span className="font-mono text-stone-600">
          {meter.used.toLocaleString("en-IN")}
          {unlimited ? "" : ` / ${meter.limit!.toLocaleString("en-IN")}`} {unitLabel[meter.unit]}
          {unlimited ? <span className="ml-1 text-stone-400">unlimited</span> : null}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
        <div
          className={`h-full rounded-full transition-all ${barColor(meter.percent)}`}
          style={{ width: unlimited ? "0%" : `${Math.max(meter.percent ?? 0, meter.used > 0 ? 2 : 0)}%` }}
        />
      </div>
    </div>
  )
}

function Fact({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-xs text-stone-600">
      {on ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" /> : <Minus className="h-3.5 w-3.5 shrink-0 text-stone-300" />}
      <span className={on ? "" : "text-stone-400"}>{children}</span>
    </li>
  )
}

export function PlanUsagePanel() {
  const { data, isLoading } = useEntitlements()
  if (isLoading || !data) return null

  const minutes = minutesLeft(data)
  const out = minutes?.limit != null && minutes.remaining === 0
  const shown = data.meters.filter((m) => m.limit !== null || m.key === "ai_minutes")

  return (
    <section id="plan-usage" className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-stone-900">Your plan</h2>
            <span className="rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">{data.name}</span>
          </div>
          <p className="mt-0.5 text-xs text-stone-500">What you have used.</p>
        </div>
        {data.is_free ? (
          <a href="#plans" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-primary/85">
            Upgrade <ArrowRight className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>

      {out ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            You have used all {minutes!.limit} call minutes{minutes!.period === "lifetime" ? " on the free plan" : " this month"}. Your AI agent will not answer new
            calls (callers hear a short unavailable message) until you upgrade.
          </span>
        </div>
      ) : null}

      <div className="mt-4 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
        {shown.map((m) => (
          <Meter key={m.key} meter={m} />
        ))}
      </div>

      <details className="mt-4 border-t border-stone-100 pt-3">
        <summary className="cursor-pointer text-sm font-medium text-stone-700">What is included</summary>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {data.max_call_seconds !== null ? <Fact on>Calls up to {Math.round(data.max_call_seconds / 60)} min each</Fact> : <Fact on>No limit on call length</Fact>}
          <Fact on={data.campaigns}>Outbound campaigns</Fact>
          <Fact on={data.recording}>Call recording</Fact>
          {data.max_concurrent_calls !== null ? <Fact on>{data.max_concurrent_calls} call at a time</Fact> : null}
          {data.daily_outbound_calls !== null ? <Fact on>Up to {data.daily_outbound_calls} outbound calls a day</Fact> : null}
        </ul>
      </details>
    </section>
  )
}

/** A thin strip across the app for workspaces on the free plan. Nothing for anyone else. */
export function FreePlanBanner() {
  const { data } = useEntitlements()
  if (!data?.is_free) return null
  const minutes = minutesLeft(data)
  const left = minutes?.remaining ?? null
  const out = left === 0

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs ${
        out ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200/70 bg-amber-50 text-amber-900"
      }`}
    >
      <span>
        <strong className="font-semibold">Free plan</strong>
        {" · "}
        {out
          ? "all 10 call minutes used. Your agent can't take new calls."
          : left !== null
            ? `${left} of ${minutes!.limit} call minutes left.`
            : "limited usage."}
      </span>
      <Link href="/billing#plans" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">
        Upgrade <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  )
}
