import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * The app's small loading mark: a glossy blue ball and a cyan one spinning together, with a quick
 * jitter that makes the highlight shimmer. It scales with the `h-*`/`w-*` classes you give it (20px
 * if you give none), so it drops in wherever a spinner icon went. See `.cp-loader` in globals.css.
 */
export function Spinner({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      role="status"
      aria-label="Loading"
      {...props}
      // `animate-spin` came from the old icon; the loader spins itself.
      className={cn("cp-loader", !/(^|\s)(size|h|w)-/.test(className ?? "") && "h-5 w-5", (className ?? "").replace(/\banimate-spin\b/g, ""))}
    />
  )
}
