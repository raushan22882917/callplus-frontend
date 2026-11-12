"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Spinner } from "./spinner"

const DEFAULT_MESSAGES = ["Loading your workspace…", "Syncing calls and conversations…", "Getting your AI agents ready…"]

/**
 * A full-screen or in-page loading state: the spinner inside a glowing orbit ring, a status line that
 * changes every couple of seconds, and a thin progress sweep. `fullscreen` covers the window; without
 * it the loader fills the page area it sits in.
 */
export function PageLoader({
  messages = DEFAULT_MESSAGES,
  fullscreen = false,
  className,
}: {
  messages?: string[]
  fullscreen?: boolean
  className?: string
}) {
  const [i, setI] = React.useState(0)
  React.useEffect(() => {
    if (messages.length < 2) return
    const t = window.setInterval(() => setI((n) => (n + 1) % messages.length), 2200)
    return () => window.clearInterval(t)
  }, [messages.length])

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-7 text-center",
        fullscreen ? "fixed inset-0 z-50 bg-background" : "min-h-[60vh] w-full",
        className,
      )}
    >
      <div className="relative grid h-32 w-32 place-items-center">
        <span aria-hidden className="cp-pl-glow absolute inset-0 rounded-full" />
        <span aria-hidden className="absolute inset-3 rounded-full border border-foreground/10" />
        <span aria-hidden className="cp-pl-orbit absolute inset-3 rounded-full" />
        <Spinner className="h-11 w-11" />
      </div>
      <div className="min-h-[2.6rem]">
        <p key={i} className="cp-pl-msg text-[14.5px] font-medium tracking-tight text-foreground">
          {messages[i]}
        </p>
        <p className="mt-1 text-[12px] text-muted-foreground">CallPlus</p>
      </div>
      <span aria-hidden className="relative block h-1 w-44 overflow-hidden rounded-full bg-foreground/10">
        <span className="cp-pl-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-[#00D4FF] to-[#2b84ff]" />
      </span>
    </div>
  )
}
