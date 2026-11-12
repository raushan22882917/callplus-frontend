"use client"

import { useEffect, useState } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { useTheme, type ThemePreference } from "@/components/providers/theme-provider"
import { cn } from "@/lib/utils"

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "Match my device", Icon: Monitor },
]

/** Light, dark, or follow the device. A small segmented control for the top bar. */
export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  const [mounted, setMounted] = useState(false)
  // The stored choice is only known in the browser, so the selected state waits for mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- standard mount flag
  useEffect(() => setMounted(true), [])
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn("inline-flex h-8 items-center gap-0.5 rounded-full border border-border bg-foreground/[0.04] p-0.5", className)}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = mounted && preference === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={cn(
              "grid h-7 w-7 place-items-center rounded-full text-stone-500 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
              selected && "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.25)]",
            )}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
          </button>
        )
      })}
    </div>
  )
}
