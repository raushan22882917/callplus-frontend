"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiListLiveCalls,
  apiListParked,
  apiMaskedBridge,
  apiParkCall,
  apiRetrieveParked,
} from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"
import { E164, Field, ListState, NativeSelect, Panel, primaryBtn } from "./common"

export function CallTools() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("calls.manage")
  const enabled = !!currentTenant?.id

  const live = useQuery({ queryKey: ["tp-live-calls", currentTenant?.id], queryFn: apiListLiveCalls, enabled, refetchInterval: 10000 })
  const parked = useQuery({ queryKey: ["tp-parked", currentTenant?.id], queryFn: apiListParked, enabled, refetchInterval: 10000 })

  const [callId, setCallId] = useState("")
  const [agentNumber, setAgentNumber] = useState("")
  const [customerNumber, setCustomerNumber] = useState("")
  const [callerId, setCallerId] = useState("")

  const park = useMutation({
    mutationFn: apiParkCall,
    onSuccess: () => {
      toast.success("Call parked")
      setCallId("")
      qc.invalidateQueries({ queryKey: ["tp-parked"] })
    },
    onError: (err) => toast.error("Could not park call", { description: getApiErrorMessage(err) }),
  })
  const retrieve = useMutation({
    mutationFn: ({ id, number }: { id: string; number: string }) => apiRetrieveParked(id, number),
    onSuccess: () => {
      toast.success("Ringing your phone to connect the parked caller")
      qc.invalidateQueries({ queryKey: ["tp-parked"] })
    },
    onError: (err) => toast.error("Could not retrieve call", { description: getApiErrorMessage(err) }),
  })
  const bridge = useMutation({
    mutationFn: apiMaskedBridge,
    onSuccess: (r) => {
      toast.success("Calling the agent first", { description: `Customer will see ${r.caller_id}` })
      setCustomerNumber("")
    },
    onError: (err) => toast.error("Could not bridge", { description: getApiErrorMessage(err) }),
  })

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel className="space-y-4 p-4">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">Call parking</h3>
          <p className="text-xs text-stone-500">Put a live call on hold in a parking conference and pick it up from any phone.</p>
        </div>
        {canManage && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <NativeSelect value={callId} onChange={(e) => setCallId(e.target.value)} aria-label="Live call">
              <option value="">{live.isLoading ? "Loading calls..." : "Choose a live call"}</option>
              {(live.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.from_number ?? "?"} → {c.to_number ?? "?"}
                </option>
              ))}
            </NativeSelect>
            <Button className={primaryBtn} disabled={!callId || park.isPending} onClick={() => park.mutate(callId)}>
              Park
            </Button>
          </div>
        )}
        <ListState
          isLoading={parked.isLoading}
          error={parked.error}
          isEmpty={(parked.data ?? []).length === 0}
          emptyTitle="No parked calls"
        >
          <ul className="divide-y divide-stone-100">
            {(parked.data ?? []).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <span className="font-mono font-semibold">Slot {p.slot}</span>
                  <span className="ml-2 text-stone-500">parked {formatDate(p.parked_at)}</span>
                </div>
                {canManage && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    disabled={retrieve.isPending}
                    onClick={() => {
                      const n = prompt("Your phone number (E.164) to ring and connect:")?.trim()
                      if (!n) return
                      if (!E164.test(n)) return toast.error("Enter the number with country code, like +919876543210")
                      retrieve.mutate({ id: p.id, number: n })
                    }}
                  >
                    Retrieve
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </ListState>
      </Panel>

      <Panel className="space-y-4 p-4">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">Masked bridge</h3>
          <p className="text-xs text-stone-500">
            Rings the agent, then connects the customer using your business number as caller ID. Neither side sees the other&apos;s number. Do-not-disturb numbers are refused.
          </p>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!E164.test(agentNumber.trim()) || !E164.test(customerNumber.trim())) {
              return toast.error("Both numbers must be E.164")
            }
            if (callerId.trim() && !E164.test(callerId.trim())) return toast.error("Enter the caller ID with country code, like +919876543210")
            bridge.mutate({
              agent_number: agentNumber.trim(),
              customer_number: customerNumber.trim(),
              caller_id: callerId.trim() || undefined,
            })
          }}
        >
          <Field label="Agent phone (E.164)">
            <Input value={agentNumber} onChange={(e) => setAgentNumber(e.target.value)} placeholder="+919876543210" className="font-mono text-xs" />
          </Field>
          <Field label="Customer phone (E.164)">
            <Input value={customerNumber} onChange={(e) => setCustomerNumber(e.target.value)} placeholder="+919812345678" className="font-mono text-xs" />
          </Field>
          <Field label="Caller ID" hint="One of your numbers. Optional if you have exactly one.">
            <Input value={callerId} onChange={(e) => setCallerId(e.target.value)} placeholder="+911234567890" className="font-mono text-xs" />
          </Field>
          <Button type="submit" className={primaryBtn} disabled={!canManage || bridge.isPending}>
            {bridge.isPending ? "Connecting..." : "Start masked call"}
          </Button>
        </form>
      </Panel>
    </div>
  )
}
