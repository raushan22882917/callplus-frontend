"use client"

import { Badge } from "@/components/ui/badge"
import { Panel } from "@/components/insights/bits"
import type { CallNotification } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"

const VARIANT = { sent: "success", failed: "destructive", skipped: "warning", pending: "secondary" } as const

export function SendLog({ items }: { items: CallNotification[] }) {
  return (
    <Panel title="Recently sent" description="Every message, including the ones that failed or were held back, and why.">
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing yet. Messages appear here after your next completed call.</p>
      ) : (
        <ul className="divide-y">
          {items.map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0 space-y-0.5">
                <p className="truncate">
                  <span className="font-medium">{n.channel === "whatsapp" ? "WhatsApp" : n.channel === "sms" ? "SMS" : "Email"}</span> to {n.audience === "staff" ? "team" : "customer"} · {n.recipient}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(n.created_at)}
                  {n.error ? ` · ${n.error}` : ""}
                </p>
              </div>
              <Badge variant={VARIANT[n.status]}>{n.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
