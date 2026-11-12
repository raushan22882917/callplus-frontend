"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { KeyRound, RefreshCw, ShieldCheck } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiRevokeApiKey } from "@/lib/api/endpoints"
import { apiRotateApiKey, apiUpdateApiKey } from "@/lib/api/security"
import type { ApiKey } from "@/lib/types/api"
import { formatDate } from "@/lib/utils"
import { keyFlags, parseIps } from "./key-health"

const GRACE_CHOICES = [
  { hours: 0, label: "Stop the old key now" },
  { hours: 1, label: "Keep it for 1 hour" },
  { hours: 24, label: "Keep it for 24 hours" },
  { hours: 168, label: "Keep it for 7 days" },
]

const FLAG_VARIANT = { danger: "destructive", warn: "warning", muted: "secondary" } as const

function EditDialog({ apiKey, onClose }: { apiKey: ApiKey; onClose: () => void }) {
  const qc = useQueryClient()
  const [name, setName] = useState(apiKey.name)
  const [ips, setIps] = useState(apiKey.allowed_ips.join(", "))
  const parsed = parseIps(ips)
  const save = useMutation({
    mutationFn: () => apiUpdateApiKey(apiKey.id, { name: name.trim(), allowed_ips: parsed.ips }),
    onSuccess: () => {
      toast.success("Key updated")
      qc.invalidateQueries({ queryKey: ["api-keys"] })
      onClose()
    },
    onError: (e) => toast.error("Couldn't update the key", { description: getApiErrorMessage(e, "Try again") }),
  })
  const invalid = !name.trim() || parsed.invalid.length > 0
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!invalid) save.mutate()
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit key</DialogTitle>
            <DialogDescription className="text-xs">The secret itself never changes. Rotate the key to get a new one.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name" className="text-xs">Name</Label>
              <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-ips" className="text-xs">Only allow these IP addresses</Label>
              <Input id="edit-ips" value={ips} onChange={(e) => setIps(e.target.value)} placeholder="203.0.113.7, 10.0.0.0/8" className="font-mono text-xs" aria-invalid={parsed.invalid.length > 0} />
              {parsed.invalid.length > 0 ? (
                <p role="alert" className="text-xs text-destructive">Not a valid IP or range: {parsed.invalid[0]}</p>
              ) : (
                <p className="text-xs text-muted-foreground">Leave blank to allow any address. If the key leaks, it is useless from anywhere else.</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="text-xs" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="text-xs" disabled={invalid || save.isPending}>
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function RotateDialog({ apiKey, onClose, onRotated }: { apiKey: ApiKey; onClose: () => void; onRotated: (secret: string) => void }) {
  const qc = useQueryClient()
  const [grace, setGrace] = useState(24)
  const rotate = useMutation({
    mutationFn: () => apiRotateApiKey(apiKey.id, grace),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["api-keys"] })
      onClose()
      onRotated(created.secret)
    },
    onError: (e) => toast.error("Couldn't rotate the key", { description: getApiErrorMessage(e, "Try again") }),
  })
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rotate &ldquo;{apiKey.name}&rdquo;</DialogTitle>
          <DialogDescription className="text-xs">
            You get a new key with the same access and IP limits. Update your app to use it, then the old key can stop working.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="space-y-2 py-2">
          <legend className="mb-1 text-xs font-medium">What should happen to the old key?</legend>
          {GRACE_CHOICES.map((choice) => (
            <label key={choice.hours} className="flex items-center gap-2 text-sm">
              <input type="radio" name="grace" checked={grace === choice.hours} onChange={() => setGrace(choice.hours)} />
              {choice.label}
            </label>
          ))}
        </fieldset>
        <DialogFooter>
          <Button variant="outline" className="text-xs" onClick={onClose}>Cancel</Button>
          <Button className="text-xs" disabled={rotate.isPending} onClick={() => rotate.mutate()}>
            {rotate.isPending && <Spinner className="mr-1.5 h-3 w-3 animate-spin" />}
            Rotate key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ApiKeysTable({ keys, loading, onSecret }: { keys: ApiKey[]; loading: boolean; onSecret: (secret: string) => void }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<ApiKey | null>(null)
  const [rotating, setRotating] = useState<ApiKey | null>(null)
  const revoke = useMutation({
    mutationFn: apiRevokeApiKey,
    onSuccess: () => {
      toast.success("Key revoked")
      qc.invalidateQueries({ queryKey: ["api-keys"] })
    },
    onError: (e) => toast.error("Could not revoke key", { description: getApiErrorMessage(e) }),
  })

  return (
    <>
      <Card className="overflow-hidden border border-border">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-5 w-5 animate-spin text-stone-400" />
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-xs text-stone-500">
            <KeyRound className="mb-2 h-8 w-8 stroke-1" />
            No API keys yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50/70 font-mono text-stone-500 ">
                <tr>
                  <th className="px-4 py-3 font-medium">NAME</th>
                  <th className="px-4 py-3 font-medium">KEY</th>
                  <th className="px-4 py-3 font-medium">ACCESS</th>
                  <th className="px-4 py-3 font-medium">LAST USED</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {keys.map((k) => {
                  const flags = keyFlags(k)
                  return (
                    <tr key={k.id} className={k.revoked_at ? "opacity-50" : ""}>
                      <td className="px-4 py-3 align-top font-medium text-stone-900">
                        {k.name} <span className="ml-1 text-[10px] uppercase text-stone-500">{k.mode}</span>
                        {flags.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {flags.map((f) => (
                              <Badge key={f.id} variant={FLAG_VARIANT[f.tone]}>{f.label}</Badge>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top font-mono">{k.prefix}…</td>
                      <td className="px-4 py-3 align-top text-stone-500">
                        <p>{k.scopes.join(", ")}</p>
                        <p className="mt-0.5 flex items-center gap-1">
                          {k.allowed_ips.length > 0 ? (
                            <>
                              <ShieldCheck className="h-3 w-3 text-emerald-600" aria-hidden />
                              <span title={k.allowed_ips.join(", ")}>Only from {k.allowed_ips.length === 1 ? k.allowed_ips[0] : `${k.allowed_ips.length} networks`}</span>
                            </>
                          ) : (
                            <span>Any IP address</span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top text-stone-500">{k.last_used_at ? formatDate(k.last_used_at) : "Never"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                        {k.revoked_at ? (
                          <span className="text-stone-500">Revoked</span>
                        ) : (
                          <>
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setEditing(k)}>Edit</Button>
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setRotating(k)}>
                              <RefreshCw className="mr-1 h-3 w-3" aria-hidden /> Rotate
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs hover:text-red-600"
                              onClick={() => confirm(`Revoke "${k.name}"? Apps using it stop working immediately.`) && revoke.mutate(k.id)}
                            >
                              Revoke
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {editing && <EditDialog apiKey={editing} onClose={() => setEditing(null)} />}
      {rotating && <RotateDialog apiKey={rotating} onClose={() => setRotating(null)} onRotated={onSecret} />}
    </>
  )
}
