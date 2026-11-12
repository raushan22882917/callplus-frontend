"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { CostStatus } from "@/lib/types/api"
import { BudgetTone, TONE_BAR, TONE_TEXT, budgetTone, money } from "./format"

/** Spend against the monthly budget, with a mark at each alert level. */
export function BudgetMeter({ status, thresholds }: { status: CostStatus; thresholds: number[] }) {
  const { spend, budget, percent_used: percent, currency, forecast } = status
  const tone: BudgetTone = budgetTone(percent)
  const width = percent == null ? 0 : Math.min(percent, 100)
  const overForecast = budget != null && forecast > budget && spend < budget

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Spend this month ({status.period})</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{money(spend, currency)}</p>
            <p className="text-sm text-muted-foreground">
              {budget == null ? "No monthly budget set" : `of ${money(budget, currency)} budget`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {status.outbound_paused && <Badge variant="destructive">Outbound calls paused</Badge>}
            {overForecast && <Badge variant="warning">On track to pass the budget</Badge>}
            {budget != null && percent != null && (
              <span className={`text-2xl font-semibold tabular-nums ${TONE_TEXT[tone]}`}>{Math.round(percent)}%</span>
            )}
          </div>
        </div>

        {budget != null && (
          <div className="space-y-1.5">
            <div
              role="progressbar"
              aria-label="Budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(width)}
              className="relative h-3 overflow-hidden rounded-full bg-muted"
            >
              <div className={`h-full transition-all ${TONE_BAR[tone]}`} style={{ width: `${width}%` }} />
              {thresholds
                .filter((t) => t > 0 && t < 100)
                .map((t) => (
                  <span key={t} className="absolute top-0 h-full w-px bg-background/80" style={{ left: `${t}%` }} aria-hidden />
                ))}
            </div>
            <div className="relative h-4 text-[10px] text-muted-foreground" aria-hidden>
              {thresholds
                .filter((t) => t > 0 && t <= 100)
                .map((t) => (
                  <span key={t} className="absolute -translate-x-1/2 tabular-nums" style={{ left: `${t}%` }}>
                    {t}%
                  </span>
                ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Projected for the month: <span className="font-medium text-foreground tabular-nums">{money(forecast, currency)}</span>
          {" · "}counts call minutes and messages at your plan&apos;s rates; the plan&apos;s fixed fee is not included.
        </p>
      </CardContent>
    </Card>
  )
}
