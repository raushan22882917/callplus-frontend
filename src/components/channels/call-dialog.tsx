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

// Indian mobile and landline numbers only: +91 and ten digits.
const E164 = /^\+91[1-9]\d{9}$/

export function CallDialog({ open, onOpenChange, title, toNumber, submitting, onSubmit }: CallDialogProps) {
  const { currentTenant } = useAuthStore()
  const [typedNumber, setTypedNumber] = useState("")
  const [agentId, setAgentId] = useState("")

  const agentsQuery = useQuery({
    queryKey: ["ai-agents", currentTenant?.id],
    queryFn: apiGetAIAgents,
    enabled: !!currentTenant?.id && open,
  })

  const number = (toNumber ?? typedNumber).trim()
  const numberValid = E164.test(number)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            An AI agent calls the customer from your business&apos;s Exotel number.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!numberValid) return
            onSubmit({
              to_number: number,
              mode: "ai",
              ai_agent_id: agentId || null,
            })
          }}
        >
          {toNumber ? (
            <p className="font-mono text-sm text-stone-700">Calling {toNumber}</p>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ctc-number">Customer number (E.164)</Label>
              <Input
                id="ctc-number"
                value={typedNumber}
                onChange={(e) => setTypedNumber(e.target.value)}
                placeholder="+919876543210"
              />
            </div>
          )}
          {!numberValid && (toNumber || typedNumber) && (
            <p className="text-xs text-red-600">
              Enter an Indian number with +91, e.g. +919876543210.
            </p>
          )}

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

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !numberValid}>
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
