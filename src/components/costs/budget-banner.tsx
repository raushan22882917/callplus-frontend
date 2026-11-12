"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, X } from "lucide-react"
import { apiGetCostStatus } from "@/lib/api/cost-controls"
import { useAuthStore } from "@/lib/stores/auth-store"
import { money } from "./format"

const KEY = "cost-banner-dismissed"

function readDismissed(): string | null {
  try {
    return window.sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Shown on every page once spend is at 80% of the budget, or outbound calls are paused. */
export function BudgetBanner() {
  const allowed = useAuthStore((s) => s.hasPermission("analytics.read"))
  const [dismissed, setDismissed] = useState<string | null>(() => (typeof window === "undefined" ? null : readDismissed()))
  const { data } = useQuery({
    queryKey: ["cost-status"],
    queryFn: apiGetCostStatus,
    enabled: allowed,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  })

  if (!allowed || !data || data.budget == null || data.percent_used == null) return null
  const paused = data.outbound_paused
  const nearing = data.percent_used >= 80
  if (!paused && !nearing) return null

  // Dismissing hides this warning until it gets worse (a higher level, or paused).
  const token = `${data.period}:${paused ? "paused" : data.level}`
  if (dismissed === token) return null

  const tone = paused || data.percent_used >= 100 ? "border-red-300 bg-red-50 text-red-900 " : "border-amber-300 bg-amber-50 text-amber-900 "

  return (
    <div role="alert" className={`mb-4 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${tone}`}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <p className="flex-1">
        {paused ? (
          <>
            <strong>Outbound calls are paused.</strong> You have used {money(data.spend, data.currency)} of your {money(data.budget, data.currency)} monthly budget. Inbound calls still work.
          </>
        ) : (
          <>
            <strong>{Math.round(data.percent_used)}% of your monthly budget is used</strong> ({money(data.spend, data.currency)} of {money(data.budget, data.currency)}).
          </>
        )}{" "}
        <Link href="/settings/costs" className="font-medium underline underline-offset-2">
          Review costs and limits
        </Link>
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        className="rounded p-0.5 opacity-70 hover:opacity-100"
        onClick={() => {
          setDismissed(token)
          try {
            window.sessionStorage.setItem(KEY, token)
          } catch {
            /* private mode: it just comes back on reload */
          }
        }}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
