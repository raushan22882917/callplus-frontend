"use client"

import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
  forwardingApi,
  queuesApi,
  ringGroupsApi,
  type CallQueue,
  type ForwardingRule,
  type RingGroup,
} from "@/lib/api/telephony_plus"
import { E164, Field, NativeSelect, invalidNumbers, parseList, primaryBtn } from "./common"

interface DialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: T | null
}

function Footer({ pending, onCancel, editing }: { pending: boolean; onCancel: () => void; editing: boolean }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" className="text-xs" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={pending} className={primaryBtn}>
        {pending ? "Saving..." : editing ? "Save changes" : "Create"}
      </Button>
    </DialogFooter>
  )
}

export function QueueDialog({
  open,
  onOpenChange,
  item,
  ringGroups,
}: DialogProps<CallQueue> & { ringGroups: RingGroup[] }) {
  const qc = useQueryClient()
  const [name, setName] = useState("")
  const [strategy, setStrategy] = useState<CallQueue["strategy"]>("round_robin")
  const [maxWait, setMaxWait] = useState(300)
  const [hold, setHold] = useState("")
  const [music, setMusic] = useState("")
  const [members, setMembers] = useState("")
  const [overflow, setOverflow] = useState<"voicemail" | "forward" | "ring_group" | "hangup">("voicemail")
  const [overflowValue, setOverflowValue] = useState("")

  useEffect(() => {
    if (!open) return
    setName(item?.name ?? "")
    setStrategy(item?.strategy ?? "round_robin")
    setMaxWait(item?.max_wait_seconds ?? 300)
    setHold(item?.hold_message ?? "Please hold, your call is important to us.")
    setMusic(item?.hold_music_url ?? "")
    setMembers((item?.members ?? []).join("\n"))
    const o = item?.overflow_action
    const kind = (o?.action as typeof overflow) ?? "voicemail"
    setOverflow(["voicemail", "forward", "ring_group", "hangup"].includes(kind) ? kind : "voicemail")
    setOverflowValue(o?.number ?? o?.target_id ?? o?.message ?? "")
  }, [open, item])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof queuesApi.create>[0]) =>
      item ? queuesApi.update(item.id, input) : queuesApi.create(input),
    onSuccess: () => {
      toast.success(item ? "Queue updated" : "Queue created")
      qc.invalidateQueries({ queryKey: ["tp-queues"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save queue", { description: getApiErrorMessage(err) }),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const list = parseList(members)
    const bad = invalidNumbers(list)
    if (bad.length) return toast.error(`These numbers need a country code: ${bad.join(", ")}`)
    if (overflow === "forward" && !E164.test(overflowValue.trim())) return toast.error("Overflow number must be E.164")
    if (overflow === "ring_group" && !overflowValue) return toast.error("Choose an overflow ring group")
    save.mutate({
      name: name.trim(),
      strategy,
      max_wait_seconds: maxWait,
      hold_message: hold.trim(),
      hold_music_url: music.trim() || null,
      members: list,
      overflow_action:
        overflow === "forward"
          ? { action: "forward", number: overflowValue.trim() }
          : overflow === "ring_group"
            ? { action: "ring_group", target_id: overflowValue }
            : overflow === "voicemail"
              ? { action: "voicemail", ...(overflowValue.trim() ? { message: overflowValue.trim() } : {}) }
              : { action: "hangup" },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{item ? "Edit queue" : "New queue"}</DialogTitle>
            <DialogDescription className="text-xs">
              Callers wait with hold music and position announcements; member numbers are rung to pick them up.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name *" className="sm:col-span-1">
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="text-xs" />
              </Field>
              <Field label="Strategy">
                <NativeSelect value={strategy} onChange={(e) => setStrategy(e.target.value as CallQueue["strategy"])}>
                  <option value="round_robin">Round robin</option>
                  <option value="longest_idle">Longest idle</option>
                  <option value="simultaneous">Ring all</option>
                </NativeSelect>
              </Field>
              <Field label="Max wait (s)">
                <Input
                  type="number"
                  min={10}
                  max={3600}
                  value={maxWait}
                  onChange={(e) => setMaxWait(Number(e.target.value))}
                  className="text-xs"
                />
              </Field>
            </div>
            <Field label="Hold message">
              <Input value={hold} onChange={(e) => setHold(e.target.value)} className="text-xs" />
            </Field>
            <Field label="Hold music URL" hint="Public mp3/wav. Leave empty for the default music.">
              <Input value={music} onChange={(e) => setMusic(e.target.value)} placeholder="https://..." className="text-xs" />
            </Field>
            <Field label="Member numbers" hint="E.164, one per line or comma separated (max 20)">
              <Textarea value={members} onChange={(e) => setMembers(e.target.value)} rows={3} className="font-mono text-xs" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="When max wait is exceeded">
                <NativeSelect
                  value={overflow}
                  onChange={(e) => {
                    setOverflow(e.target.value as typeof overflow)
                    setOverflowValue("")
                  }}
                >
                  <option value="voicemail">Take a voicemail</option>
                  <option value="forward">Forward to number</option>
                  <option value="ring_group">Ring a group</option>
                  <option value="hangup">Hang up</option>
                </NativeSelect>
              </Field>
              {overflow === "ring_group" ? (
                <Field label="Ring group">
                  <NativeSelect value={overflowValue} onChange={(e) => setOverflowValue(e.target.value)}>
                    <option value="">Select...</option>
                    {ringGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              ) : overflow === "forward" ? (
                <Field label="Forward number">
                  <Input value={overflowValue} onChange={(e) => setOverflowValue(e.target.value)} placeholder="+919876543210" className="font-mono text-xs" />
                </Field>
              ) : overflow === "voicemail" ? (
                <Field label="Voicemail prompt">
                  <Input value={overflowValue} onChange={(e) => setOverflowValue(e.target.value)} placeholder="Optional" className="text-xs" />
                </Field>
              ) : null}
            </div>
          </div>
          <Footer pending={save.isPending} onCancel={() => onOpenChange(false)} editing={!!item} />
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RingGroupDialog({ open, onOpenChange, item }: DialogProps<RingGroup>) {
  const qc = useQueryClient()
  const [name, setName] = useState("")
  const [members, setMembers] = useState("")
  const [strategy, setStrategy] = useState<RingGroup["strategy"]>("simultaneous")
  const [timeout, setTimeoutSeconds] = useState(20)

  useEffect(() => {
    if (!open) return
    setName(item?.name ?? "")
    setMembers((item?.members ?? []).join("\n"))
    setStrategy(item?.strategy ?? "simultaneous")
    setTimeoutSeconds(item?.timeout_seconds ?? 20)
  }, [open, item])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof ringGroupsApi.create>[0]) =>
      item ? ringGroupsApi.update(item.id, input) : ringGroupsApi.create(input),
    onSuccess: () => {
      toast.success(item ? "Ring group updated" : "Ring group created")
      qc.invalidateQueries({ queryKey: ["tp-ring-groups"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save ring group", { description: getApiErrorMessage(err) }),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const list = parseList(members)
    const bad = invalidNumbers(list)
    if (!list.length) return toast.error("Add at least one member number")
    if (bad.length) return toast.error(`These numbers need a country code: ${bad.join(", ")}`)
    save.mutate({ name: name.trim(), members: list, strategy, timeout_seconds: timeout })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{item ? "Edit ring group" : "New ring group"}</DialogTitle>
            <DialogDescription className="text-xs">
              Simultaneous rings everyone at once; sequential tries members in order.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Field label="Name *">
              <Input value={name} onChange={(e) => setName(e.target.value)} required className="text-xs" />
            </Field>
            <Field label="Member numbers *" hint="E.164, one per line or comma separated (max 10)">
              <Textarea value={members} onChange={(e) => setMembers(e.target.value)} rows={3} className="font-mono text-xs" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Strategy">
                <NativeSelect value={strategy} onChange={(e) => setStrategy(e.target.value as RingGroup["strategy"])}>
                  <option value="simultaneous">Simultaneous</option>
                  <option value="sequential">Sequential</option>
                </NativeSelect>
              </Field>
              <Field label="Ring timeout (s)">
                <Input type="number" min={5} max={60} value={timeout} onChange={(e) => setTimeoutSeconds(Number(e.target.value))} className="text-xs" />
              </Field>
            </div>
          </div>
          <Footer pending={save.isPending} onCancel={() => onOpenChange(false)} editing={!!item} />
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ForwardingDialog({
  open,
  onOpenChange,
  item,
  queues,
  ringGroups,
}: DialogProps<ForwardingRule> & { queues: CallQueue[]; ringGroups: RingGroup[] }) {
  const qc = useQueryClient()
  const [number, setNumber] = useState("")
  const [condition, setCondition] = useState<ForwardingRule["condition"]>("always")
  const [type, setType] = useState<ForwardingRule["destination_type"]>("number")
  const [destination, setDestination] = useState("")
  const [priority, setPriority] = useState(100)
  const [active, setActive] = useState(true)

  useEffect(() => {
    if (!open) return
    setNumber(item?.number ?? "")
    setCondition(item?.condition ?? "always")
    setType(item?.destination_type ?? "number")
    setDestination(item?.destination ?? "")
    setPriority(item?.priority ?? 100)
    setActive(item?.is_active ?? true)
  }, [open, item])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof forwardingApi.create>[0]) =>
      item
        ? forwardingApi.update(item.id, {
            condition: input.condition,
            destination: input.destination,
            priority: input.priority,
            is_active: input.is_active,
          })
        : forwardingApi.create(input),
    onSuccess: () => {
      toast.success(item ? "Rule updated" : "Rule created")
      qc.invalidateQueries({ queryKey: ["tp-forwarding"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save rule", { description: getApiErrorMessage(err) }),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!E164.test(number.trim())) return toast.error("Enter the number with country code, like +919876543210")
    if (type === "number" && !E164.test(destination.trim())) return toast.error("Destination must be E.164")
    if (type !== "number" && !destination) return toast.error("Choose a destination")
    save.mutate({
      number: number.trim(),
      condition,
      destination_type: type,
      destination: destination.trim(),
      priority,
      is_active: active,
    })
  }

  const pool = type === "queue" ? queues : ringGroups

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{item ? "Edit forwarding rule" : "New forwarding rule"}</DialogTitle>
            <DialogDescription className="text-xs">
              Applied before the IVR/AI agent. The lowest priority number that matches wins.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Field label="Incoming number (E.164) *">
              <Input value={number} onChange={(e) => setNumber(e.target.value)} disabled={!!item} placeholder="+919876543210" className="font-mono text-xs" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="When">
                <NativeSelect value={condition} onChange={(e) => setCondition(e.target.value as ForwardingRule["condition"])}>
                  <option value="always">Always</option>
                  <option value="after_hours">After business hours</option>
                </NativeSelect>
              </Field>
              <Field label="Priority">
                <Input type="number" min={0} max={10000} value={priority} onChange={(e) => setPriority(Number(e.target.value))} className="text-xs" />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Forward to">
                <NativeSelect
                  value={type}
                  disabled={!!item}
                  onChange={(e) => {
                    setType(e.target.value as ForwardingRule["destination_type"])
                    setDestination("")
                  }}
                >
                  <option value="number">A phone number</option>
                  <option value="ring_group">A ring group</option>
                  <option value="queue">A queue</option>
                </NativeSelect>
              </Field>
              {type === "number" ? (
                <Field label="Destination number">
                  <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="+919876543210" className="font-mono text-xs" />
                </Field>
              ) : (
                <Field label="Destination">
                  <NativeSelect value={destination} onChange={(e) => setDestination(e.target.value)}>
                    <option value="">Select...</option>
                    {pool.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </div>
            <Field label="Active">
              <div className="flex h-9 items-center">
                <Switch checked={active} onCheckedChange={setActive} />
              </div>
            </Field>
          </div>
          <Footer pending={save.isPending} onCancel={() => onOpenChange(false)} editing={!!item} />
        </form>
      </DialogContent>
    </Dialog>
  )
}
