"use client"

import { useState } from "react"
import { PhoneCall } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { apiGetAIAgents } from "@/lib/api/endpoints"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { CallOptions } from "@/lib/api/channels"

interface CallDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Number to dial; when omitted the dialog asks for one. */
  toNumber?: string | null
  submitting: boolean
  onSubmit: (options: CallOptions & { to_number: string }) => void
}

const E164 = /^\+[1-9]\d{4,18}$/

export function CallDialog({ open, onOpenChange, title, toNumber, submitting, onSubmit }: CallDialogProps) {
  const { currentTenant } = useAuthStore()
  const [mode, setMode] = useState<"ai" | "bridge">("ai")
  const [typedNumber, setTypedNumber] = useState("")
  const [agentPhone, setAgentPhone] = useState("")
  const [agentId, setAgentId] = useState("")

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id && open,
  })

  const number = (toNumber ?? typedNumber).trim()
  const numberValid = E164.test(number)
  const bridgeValid = mode === "ai" || E164.test(agentPhone.trim())

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Let an AI agent place the call, or ring your own phone first and connect you to the customer.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!numberValid || !bridgeValid) return
            onSubmit({
              to_number: number,
              mode,
              ai_agent_id: mode === "ai" && agentId ? agentId : null,
              agent_phone: mode === "bridge" ? agentPhone.trim() : null,
            })
          }}
        >
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Call mode">
            {(["ai", "bridge"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                  mode === m
                    ? "border-emerald-600 bg-emerald-600/10 text-stone-900"
                    : "border-stone-200 text-stone-500 hover:bg-stone-50"
                }`}
              >
                <span className="block font-semibold">{m === "ai" ? "AI agent calls" : "Bridge to my phone"}</span>
                <span className="text-[11px]">
                  {m === "ai" ? "Outbound AI conversation" : "We ring you, then the customer"}
                </span>
              </button>
            ))}
          </div>

          {toNumber ? (
            <p className="font-mono text-sm text-stone-700">Calling {toNumber}</p>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ctc-number">Customer number (E.164)</Label>
              <Input
                id="ctc-number"
                value={typedNumber}
                onChange={(e) => setTypedNumber(e.target.value)}
                placeholder="+15551234567"
              />
            </div>
          )}
          {!numberValid && (toNumber || typedNumber) && (
            <p className="text-xs text-red-600">
              Number must be in international format, e.g. +15551234567.
            </p>
          )}

          {mode === "ai" ? (
            <div className="space-y-1.5">
              <Label htmlFor="ctc-agent">AI agent</Label>
              <select
                id="ctc-agent"
                value={agentId}
                onChange={(e) => setAgentId(e.target.value)}
                className="h-9 w-full rounded-md border border-stone-200 bg-card px-3 text-sm "
              >
                <option value="">Default (only active agent)</option>
                {(agentsQuery.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ctc-agent-phone">Your phone number (E.164)</Label>
              <Input
                id="ctc-agent-phone"
                value={agentPhone}
                onChange={(e) => setAgentPhone(e.target.value)}
                placeholder="+15557654321"
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !numberValid || !bridgeValid}>
              {submitting ? (
                <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
              )}
              Place call
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
