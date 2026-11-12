"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiAddDnd, apiCheckDnd, apiListDnd, apiRemoveDnd } from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"
import { E164, Field, ListState, Panel, primaryBtn } from "./common"

export function DndRegistry() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("settings.manage")
  const list = useQuery({ queryKey: ["tp-dnd", currentTenant?.id], queryFn: apiListDnd, enabled: !!currentTenant?.id })

  const [number, setNumber] = useState("")
  const [note, setNote] = useState("")
  const [checkNumber, setCheckNumber] = useState("")
  const [verdict, setVerdict] = useState<string | null>(null)

  const add = useMutation({
    mutationFn: apiAddDnd,
    onSuccess: () => {
      toast.success("Number added to the DND registry")
      setNumber("")
      setNote("")
      qc.invalidateQueries({ queryKey: ["tp-dnd"] })
    },
    onError: (err) => toast.error("Could not add number", { description: getApiErrorMessage(err) }),
  })
  const remove = useMutation({
    mutationFn: apiRemoveDnd,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-dnd"] }),
    onError: (err) => toast.error("Could not remove number", { description: getApiErrorMessage(err) }),
  })
  const check = useMutation({
    mutationFn: apiCheckDnd,
    onSuccess: (r) =>
      setVerdict(
        r.allowed
          ? "Allowed: this number can be called right now."
          : r.reason === "outside_call_window"
            ? "Not now: it is inside quiet hours for that number's timezone."
            : r.reason === "dnd"
              ? "Blocked: the number is on the DND registry."
              : "Blocked: the number is on the blocklist."
      ),
    onError: (err) => toast.error("Check failed", { description: getApiErrorMessage(err) }),
  })

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <Panel>
        <ListState
          isLoading={list.isLoading}
          error={list.error}
          isEmpty={(list.data ?? []).length === 0}
          emptyTitle="DND registry is empty"
          emptyHint="Numbers here are never dialed by campaigns or masked bridges. Campaign contacts who answer 'do not call' are added automatically."
        >
          <ul className="divide-y divide-stone-100">
            {(list.data ?? []).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-stone-900">{d.e164_number}</span>
                  <span className="ml-2 text-stone-500">
                    {d.source.replace("_", " ")} · {formatDate(d.created_at)}
                  </span>
                  {d.note && <p className="truncate text-stone-500">{d.note}</p>}
                </div>
                {canManage && (
                  <Button variant="ghost" size="sm" aria-label={`Remove ${d.e164_number}`} className="text-stone-500 hover:text-red-600" onClick={() => remove.mutate(d.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </ListState>
      </Panel>

      <div className="space-y-4">
        {canManage && (
          <Panel className="p-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (!E164.test(number.trim())) return toast.error("Enter the number with country code, like +919876543210")
                add.mutate({ e164_number: number.trim(), note: note.trim() || undefined })
              }}
            >
              <Field label="Add number (E.164)">
                <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="+919876543210" className="font-mono text-xs" />
              </Field>
              <Field label="Note">
                <Input value={note} onChange={(e) => setNote(e.target.value)} className="text-xs" />
              </Field>
              <Button type="submit" className={primaryBtn} disabled={add.isPending}>
                Add to DND
              </Button>
            </form>
          </Panel>
        )}
        <Panel className="p-4">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (!E164.test(checkNumber.trim())) return toast.error("Enter the number with country code, like +919876543210")
              setVerdict(null)
              check.mutate({ e164_number: checkNumber.trim(), enforce_quiet_hours: true })
            }}
          >
            <Field label="Can we call this number now?" hint="Checks blocklist, DND and 9pm-9am quiet hours">
              <Input value={checkNumber} onChange={(e) => setCheckNumber(e.target.value)} placeholder="+919876543210" className="font-mono text-xs" />
            </Field>
            <Button type="submit" variant="outline" className="text-xs" disabled={check.isPending}>
              Check
            </Button>
            {verdict && <p className="text-xs text-stone-700">{verdict}</p>}
          </form>
        </Panel>
      </div>
    </div>
  )
}
