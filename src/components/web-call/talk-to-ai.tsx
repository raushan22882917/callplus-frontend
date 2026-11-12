"use client"

import * as React from "react"
import { Phone } from "lucide-react"
import { API_BASE_URL } from "@/lib/api/client"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { WebCallPanel } from "./web-call-panel"

/**
 * "Talk to our AI": a button that opens the web call card. It only shows when the site has a demo agent
 * set up (the API's WEB_CALL_DEMO_KEY), so it never leads to a call that cannot connect.
 */
export function TalkToAi({ className }: { className?: string }) {
  const [key, setKey] = React.useState<string | null>(null)
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    let alive = true
    fetch(`${API_BASE_URL}/channels/webcall/demo`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean; key?: string | null } | null) => {
        if (alive && d?.enabled && d.key) setKey(d.key)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  if (!key) return null
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={cn("inline-flex items-center gap-2 rounded-lg border border-[#00D66B]/40 bg-[#00D66B]/10 px-5 py-2.5 text-[14.5px] font-medium text-[#7dffbf] transition hover:bg-[#00D66B]/20", className)}>
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00D66B] opacity-75" />
            <span className="relative h-2 w-2 rounded-full bg-[#00D66B]" />
          </span>
          <Phone className="h-4 w-4" /> Talk to our AI
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm border-foreground/10 bg-[#06142F] py-10 text-white">
        <DialogTitle className="sr-only">Talk to our AI</DialogTitle>
        <DialogDescription className="sr-only">Start a free voice call with the CallPlus AI receptionist from your browser.</DialogDescription>
        {/* Closing the dialog hangs up: the panel unmounts and ends the call. */}
        {open ? <WebCallPanel publicKey={key} title="Talk to our AI" /> : null}
      </DialogContent>
    </Dialog>
  )
}
