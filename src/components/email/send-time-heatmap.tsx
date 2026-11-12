import { WEEKDAYS } from "@/lib/api/email-studio"

const HOURS = [8, 10, 12, 14, 16, 18, 20]

/** When readers engage: weekday by hour, in the business's own time zone. Darker means more opens and clicks. */
export function SendTimeHeatmap({ grid, timezone, empty }: { grid: number[][]; timezone: string; empty: boolean }) {
  const max = Math.max(1, ...grid.flat())
  return (
    <figure className="min-w-0">
      <div className="overflow-x-auto">
        <div className="grid min-w-[420px] grid-cols-[2.4rem_repeat(13,minmax(0,1fr))] items-center gap-[3px] text-[10px] text-muted-foreground" role="img" aria-label={empty ? "No opens yet, so no pattern to show" : "Opens and clicks by weekday and hour"}>
          <span />
          {Array.from({ length: 13 }, (_, i) => 8 + i).map((hour) => (
            <span key={hour} className="text-center tabular-nums">{HOURS.includes(hour) ? hour : ""}</span>
          ))}
          {grid.map((row, day) => (
            <div key={WEEKDAYS[day]} className="contents">
              <span>{WEEKDAYS[day].slice(0, 3)}</span>
              {Array.from({ length: 13 }, (_, i) => 8 + i).map((hour) => {
                const value = row[hour] ?? 0
                return (
                  <span
                    key={hour}
                    title={`${WEEKDAYS[day]} ${String(hour).padStart(2, "0")}:00 · ${value} ${value === 1 ? "open or click" : "opens and clicks"}`}
                    className="h-5 rounded-[4px] border border-border/60 bg-primary"
                    style={{ opacity: value === 0 ? 0.06 : 0.18 + 0.82 * (value / max) }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 text-[12px] text-muted-foreground">
        {empty ? "This fills in as people open your emails." : "Darker is busier."} Times are in {timezone}.
      </figcaption>
    </figure>
  )
}
