import { cn } from "@/lib/utils"

const TONE = {
  good: "text-emerald-600 dark:text-emerald-400",
  fair: "text-amber-600 dark:text-amber-400",
  risky: "text-red-600 dark:text-red-400",
} as const

/** A score out of 100 as a ring, with the word underneath so colour is never the only signal. */
export function ScoreRing({ score, label, size = 72, className }: { score: number; label: "good" | "fair" | "risky"; size?: number; className?: string }) {
  const radius = 15.9155
  const filled = Math.max(0, Math.min(100, score))
  return (
    <div className={cn("relative grid shrink-0 place-items-center", TONE[label], className)} style={{ width: size, height: size }} role="img" aria-label={`Score ${score} out of 100, ${label}`}>
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={radius} fill="none" strokeWidth="3.2" className="stroke-border" />
        <circle cx="18" cy="18" r={radius} fill="none" strokeWidth="3.2" strokeLinecap="round" stroke="currentColor" strokeDasharray={`${filled} ${100 - filled}`} />
      </svg>
      <span className="text-center leading-none">
        <span className="block text-[20px] font-semibold tabular-nums tracking-[-0.03em]">{score}</span>
        <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wide">{label}</span>
      </span>
    </div>
  )
}
