"use client"

import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  numberRoutingApi,
  sipTrunksApi,
  type CallQueue,
  type IvrMenu,
  type NumberRouting,
  type RingGroup,
  type SimpleAgent,
  type SipTrunk,
} from "@/lib/api/telephony_plus"
import { E164, Field, NativeSelect, primaryBtn } from "./common"

interface DialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: T | null
}

export function SipTrunkDialog({ open, onOpenChange, item }: DialogProps<SipTrunk>) {
  const qc = useQueryClient()
  const [label, setLabel] = useState("")
  const [provider, setProvider] = useState("twilio")
  const [termination, setTermination] = useState("")
  const [origination, setOrigination] = useState("")
  const [callerId, setCallerId] = useState("")
  const [credRef, setCredRef] = useState("")
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (!open) return
    setLabel(item?.label ?? "")
    setProvider(item?.provider ?? "twilio")
    setTermination(item?.termination_uri ?? "")
    setOrigination(item?.origination_uri ?? "")
    setCallerId(item?.caller_id ?? "")
    setCredRef(item?.credentials_ref ?? "")
    setActive(item?.is_active ?? true)
  }, [open, item])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof sipTrunksApi.create>[0]) =>
      item ? sipTrunksApi.update(item.id, input) : sipTrunksApi.create(input),
    onSuccess: () => {
      toast.success(item ? "Trunk updated" : "Trunk created")
      qc.invalidateQueries({ queryKey: ["tp-sip"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save trunk", { description: getApiErrorMessage(err) }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (callerId.trim() && !E164.test(callerId.trim())) return toast.error("Enter the caller ID with country code, like +919876543210")
            save.mutate({
              label: label.trim(),
              provider: provider.trim() || "twilio",
              termination_uri: termination.trim(),
              origination_uri: origination.trim() || null,
              caller_id: callerId.trim() || null,
              credentials_ref: credRef.trim() || null,
              is_active: active,
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>{item ? "Edit SIP trunk" : "New SIP trunk"}</DialogTitle>
            <DialogDescription className="text-xs">
              Twilio trunks can be synced as Elastic SIP trunks. Termination URIs look like acme.pstn.twilio.com.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Label *">
                <Input value={label} onChange={(e) => setLabel(e.target.value)} required className="text-xs" />
              </Field>
              <Field label="Provider">
                <Input value={provider} onChange={(e) => setProvider(e.target.value)} className="text-xs" />
              </Field>
            </div>
            <Field label="Termination URI *" hint="Where your PBX sends outbound calls">
              <Input value={termination} onChange={(e) => setTermination(e.target.value)} required placeholder="acme.pstn.twilio.com" className="font-mono text-xs" />
            </Field>
            <Field label="Origination URI" hint="Where inbound calls are delivered, e.g. sip:pbx.example.com:5060">
              <Input value={origination} onChange={(e) => setOrigination(e.target.value)} className="font-mono text-xs" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Caller ID (E.164)">
                <Input value={callerId} onChange={(e) => setCallerId(e.target.value)} placeholder="+911234567890" className="font-mono text-xs" />
              </Field>
              <Field label="Credentials reference" hint="Name of the stored secret, never the secret itself">
                <Input value={credRef} onChange={(e) => setCredRef(e.target.value)} className="text-xs" />
              </Field>
            </div>
            <Field label="Active">
              <div className="flex h-9 items-center">
                <Switch checked={active} onCheckedChange={setActive} />
              </div>
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="text-xs" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending} className={primaryBtn}>
              {save.isPending ? "Saving..." : item ? "Save changes" : "Create trunk"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NumberRoutingDialog({
  open,
  onOpenChange,
  item,
  menus,
  queues,
  ringGroups,
  agents,
}: DialogProps<NumberRouting> & {
  menus: IvrMenu[]
  queues: CallQueue[]
  ringGroups: RingGroup[]
  agents: SimpleAgent[]
}) {
  const qc = useQueryClient()
  const [number, setNumber] = useState("")
  const [department, setDepartment] = useState("")
  const [type, setType] = useState<NumberRouting["target_type"]>("ivr")
  const [target, setTarget] = useState("")

  useEffect(() => {
    if (!open) return
    setNumber(item?.e164_number ?? "")
    setDepartment(item?.department ?? "")
    setType(item?.target_type ?? "ivr")
    setTarget(item?.target_id ?? "")
  }, [open, item])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof numberRoutingApi.create>[0]) =>
      item
        ? numberRoutingApi.update(item.id, {
            department: input.department,
            target_type: input.target_type,
            target_id: input.target_id,
          })
        : numberRoutingApi.create(input),
    onSuccess: () => {
      toast.success(item ? "Routing updated" : "Routing created")
      qc.invalidateQueries({ queryKey: ["tp-number-routing"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save routing", { description: getApiErrorMessage(err) }),
  })

  const pool = type === "ivr" ? menus : type === "queue" ? queues : type === "ring_group" ? ringGroups : agents

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!E164.test(number.trim())) return toast.error("Enter the number with country code, like +919876543210")
            if (!target) return toast.error("Choose a target")
            save.mutate({
              e164_number: number.trim(),
              department: department.trim() || null,
              target_type: type,
              target_id: target,
            })
          }}
        >
          <DialogHeader>
            <DialogTitle>{item ? "Edit number routing" : "Route a number"}</DialogTitle>
            <DialogDescription className="text-xs">
              Send each of your numbers to its own department, IVR, queue, ring group or AI agent.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Number (E.164) *">
                <Input value={number} disabled={!!item} onChange={(e) => setNumber(e.target.value)} placeholder="+911234567890" className="font-mono text-xs" />
              </Field>
              <Field label="Department">
                <Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Sales" className="text-xs" />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Route to">
                <NativeSelect
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value as NumberRouting["target_type"])
                    setTarget("")
                  }}
                >
                  <option value="ivr">IVR menu</option>
                  <option value="queue">Queue</option>
                  <option value="ring_group">Ring group</option>
                  <option value="ai_agent">AI agent</option>
                </NativeSelect>
              </Field>
              <Field label="Target">
                <NativeSelect value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Select...</option>
                  {pool.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="text-xs" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending} className={primaryBtn}>
              {save.isPending ? "Saving..." : item ? "Save changes" : "Create routing"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
