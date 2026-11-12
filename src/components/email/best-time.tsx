"use client"

import { Clock3 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SendSlot } from "@/lib/api/email-studio"

const SOURCE: Record<SendSlot["source"], string> = {
  learned: "From your readers",
  mixed: "Learning from your readers",
  default: "Typical best time",
}

/** The AI's suggested send times. Choosing one is the whole interaction; the reason is shown, not hidden. */
export function BestTimeChoices({
  slots,
  value,
  onPick,
  formatAt,
  disabled,
}: {
  slots: SendSlot[]
  value?: string | null
  onPick: (slot: SendSlot) => void
  formatAt: (iso: string) => string
  disabled?: boolean
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-3" aria-label="Suggested send times">
      {slots.map((slot, index) => {
        const selected = value === slot.at
        return (
          <li key={slot.at}>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onPick(slot)}
              className={cn(
                "flex h-full w-full flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:opacity-60",
                selected ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-foreground/[0.04]",
              )}
            >
              <span className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
                <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" aria-hidden />{index === 0 ? "Best" : `Option ${index + 1}`}</span>
                <span className="tabular-nums">{slot.score}%</span>
              </span>
              <span className="text-[13.5px] font-medium text-foreground">{formatAt(slot.at)}</span>
              <span className="text-[11.5px] leading-snug text-muted-foreground">{SOURCE[slot.source]}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
