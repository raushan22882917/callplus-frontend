"use client"

import { useEffect, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Plus, Trash2 } from "lucide-react"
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
  ivrMenusApi,
  type CallQueue,
  type IvrAction,
  type IvrActionKind,
  type IvrMenu,
  type RingGroup,
  type SimpleAgent,
} from "@/lib/api/telephony_plus"
import { E164, Field, NativeSelect, primaryBtn } from "./common"

export const ACTION_LABELS: Record<IvrActionKind, string> = {
  ai_agent: "Connect to AI agent",
  queue: "Send to queue",
  ring_group: "Ring a group",
  forward: "Forward to number",
  voicemail: "Take a voicemail",
  submenu: "Open sub-menu",
  hangup: "Hang up",
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "*", "#"]

interface Row {
  digit: string
  action: IvrActionKind
  target_id: string
  number: string
  message: string
  label: string
}

function emptyRow(used: string[]): Row {
  return {
    digit: DIGITS.find((d) => !used.includes(d)) ?? "1",
    action: "queue",
    target_id: "",
    number: "",
    message: "",
    label: "",
  }
}

function toRows(options: Record<string, IvrAction>): Row[] {
  return Object.entries(options).map(([digit, a]) => ({
    digit,
    action: a.action,
    target_id: a.target_id ?? "",
    number: a.number ?? "",
    message: a.message ?? "",
    label: a.label ?? "",
  }))
}

function rowToAction(r: Row): IvrAction {
  const a: IvrAction = { action: r.action }
  if (["ai_agent", "queue", "ring_group", "submenu"].includes(r.action)) a.target_id = r.target_id
  if (r.action === "forward") a.number = r.number.trim()
  if (r.action === "voicemail" || r.action === "hangup") {
    if (r.message.trim()) a.message = r.message.trim()
  }
  if (r.label.trim()) a.label = r.label.trim()
  return a
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  menu: IvrMenu | null
  menus: IvrMenu[]
  queues: CallQueue[]
  ringGroups: RingGroup[]
  agents: SimpleAgent[]
}

export function IvrMenuDialog({ open, onOpenChange, menu, menus, queues, ringGroups, agents }: Props) {
  const qc = useQueryClient()
  const [name, setName] = useState("")
  const [number, setNumber] = useState("")
  const [language, setLanguage] = useState("en-IN")
  const [greeting, setGreeting] = useState("")
  const [timeoutSeconds, setTimeoutSeconds] = useState(6)
  const [maxRetries, setMaxRetries] = useState(2)
  const [isActive, setIsActive] = useState(true)
  const [afterHours, setAfterHours] = useState("")
  const [rows, setRows] = useState<Row[]>([])

  useEffect(() => {
    if (!open) return
    setName(menu?.name ?? "")
    setNumber(menu?.number ?? "")
    setLanguage(menu?.language ?? "en-IN")
    setGreeting(menu?.greeting_text ?? "")
    setTimeoutSeconds(menu?.timeout_seconds ?? 6)
    setMaxRetries(menu?.max_retries ?? 2)
    setIsActive(menu?.is_active ?? true)
    setAfterHours(menu?.after_hours_message ?? "")
    setRows(menu ? toRows(menu.options) : [emptyRow([])])
  }, [open, menu])

  const save = useMutation({
    mutationFn: (input: Parameters<typeof ivrMenusApi.create>[0]) =>
      menu ? ivrMenusApi.update(menu.id, input) : ivrMenusApi.create(input),
    onSuccess: () => {
      toast.success(menu ? "IVR menu updated" : "IVR menu created")
      qc.invalidateQueries({ queryKey: ["ivr-menus"] })
      onOpenChange(false)
    },
    onError: (err) => toast.error("Could not save menu", { description: getApiErrorMessage(err) }),
  })

  const updateRow = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const digits = rows.map((r) => r.digit)
    if (new Set(digits).size !== digits.length) {
      toast.error("Each digit can only be used once")
      return
    }
    if (number.trim() && !E164.test(number.trim())) {
      toast.error("Enter the number with country code, like +919876543210, e.g. +919876543210")
      return
    }
    for (const r of rows) {
      if (["ai_agent", "queue", "ring_group", "submenu"].includes(r.action) && !r.target_id) {
        toast.error(`Option ${r.digit}: choose a target`)
        return
      }
      if (r.action === "forward" && !E164.test(r.number.trim())) {
        toast.error(`Option ${r.digit}: forwarding number needs a country code, like +919876543210`)
        return
      }
    }
    save.mutate({
      name: name.trim(),
      number: number.trim() || null,
      greeting_text: greeting.trim(),
      language,
      options: Object.fromEntries(rows.map((r) => [r.digit, rowToAction(r)])),
      is_active: isActive,
      timeout_seconds: timeoutSeconds,
      max_retries: maxRetries,
      after_hours_action: null,
      after_hours_message: afterHours.trim() || null,
    })
  }

  const targets = (kind: IvrActionKind): { id: string; name: string }[] => {
    if (kind === "queue") return queues
    if (kind === "ring_group") return ringGroups
    if (kind === "ai_agent") return agents
    if (kind === "submenu") return menus.filter((m) => m.id !== menu?.id)
    return []
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{menu ? "Edit IVR menu" : "New IVR menu"}</DialogTitle>
            <DialogDescription className="text-xs">
              Callers hear the greeting and press a digit. Unmapped digits re-prompt up to the retry limit.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name *">
                <Input value={name} onChange={(e) => setName(e.target.value)} required className="text-xs" />
              </Field>
              <Field label="Answers number (E.164)" hint="Must be one of your phone numbers">
                <Input
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="+919876543210"
                  className="font-mono text-xs"
                />
              </Field>
            </div>
            <Field label="Greeting *">
              <Textarea
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                rows={3}
                required
                placeholder="Welcome to Acme. Press 1 for sales, 2 for support."
                className="text-xs"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="Language">
                <NativeSelect value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {["en-IN", "en-US", "en-GB", "hi-IN", "ta-IN", "te-IN", "bn-IN", "mr-IN"].map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Digit timeout (s)">
                <Input
                  type="number"
                  min={2}
                  max={30}
                  value={timeoutSeconds}
                  onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                  className="text-xs"
                />
              </Field>
              <Field label="Max retries">
                <Input
                  type="number"
                  min={0}
                  max={5}
                  value={maxRetries}
                  onChange={(e) => setMaxRetries(Number(e.target.value))}
                  className="text-xs"
                />
              </Field>
              <Field label="Active">
                <div className="flex h-9 items-center">
                  <Switch checked={isActive} onCheckedChange={setIsActive} />
                </div>
              </Field>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-700">Digit options</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  disabled={rows.length >= DIGITS.length}
                  onClick={() => setRows((prev) => [...prev, emptyRow(prev.map((r) => r.digit))])}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add option
                </Button>
              </div>
              {rows.length === 0 && (
                <p className="rounded-md border border-dashed border-stone-300 p-3 text-xs text-stone-500">
                  No options yet. Callers will only hear the greeting.
                </p>
              )}
              {rows.map((r, i) => {
                const list = targets(r.action)
                return (
                  <div
                    key={i}
                    className="grid grid-cols-[4.5rem_1fr] gap-2 rounded-md border border-stone-200 p-2 sm:grid-cols-[4.5rem_12rem_1fr_auto]"
                  >
                    <NativeSelect value={r.digit} onChange={(e) => updateRow(i, { digit: e.target.value })} aria-label="Digit">
                      {DIGITS.map((d) => (
                        <option key={d}>{d}</option>
                      ))}
                    </NativeSelect>
                    <NativeSelect
                      value={r.action}
                      onChange={(e) => updateRow(i, { action: e.target.value as IvrActionKind, target_id: "" })}
                      aria-label="Action"
                    >
                      {(Object.keys(ACTION_LABELS) as IvrActionKind[]).map((k) => (
                        <option key={k} value={k}>
                          {ACTION_LABELS[k]}
                        </option>
                      ))}
                    </NativeSelect>
                    <div className="col-span-2 sm:col-span-1">
                      {list.length > 0 || ["queue", "ring_group", "ai_agent", "submenu"].includes(r.action) ? (
                        <NativeSelect
                          value={r.target_id}
                          onChange={(e) => updateRow(i, { target_id: e.target.value })}
                          aria-label="Target"
                        >
                          <option value="">Select...</option>
                          {list.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </NativeSelect>
                      ) : r.action === "forward" ? (
                        <Input
                          value={r.number}
                          onChange={(e) => updateRow(i, { number: e.target.value })}
                          placeholder="+919876543210"
                          className="font-mono text-xs"
                          aria-label="Forward number"
                        />
                      ) : (
                        <Input
                          value={r.message}
                          onChange={(e) => updateRow(i, { message: e.target.value })}
                          placeholder={r.action === "voicemail" ? "Voicemail prompt (optional)" : "Goodbye message (optional)"}
                          className="text-xs"
                          aria-label="Message"
                        />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="col-span-2 justify-self-end text-stone-500 hover:text-red-600 sm:col-span-1"
                      onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label={`Remove option ${r.digit}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )
              })}
            </div>

            <Field
              label="After-hours message"
              hint="Spoken, then the call ends, when the business-hours module marks you closed. Leave empty to ignore business hours."
            >
              <Textarea value={afterHours} onChange={(e) => setAfterHours(e.target.value)} rows={2} className="text-xs" />
            </Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" className="text-xs" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending} className={primaryBtn}>
              {save.isPending ? "Saving..." : menu ? "Save changes" : "Create menu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
