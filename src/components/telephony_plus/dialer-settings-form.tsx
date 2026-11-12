"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiGetUsers } from "@/lib/api/endpoints"
import {
  apiGetDialerSettings,
  apiPutDialerSettings,
  type DialerMode,
  type DialerSettingsInput,
} from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { Field, ListState, NativeSelect, Panel, primaryBtn } from "./common"

const MODE_HELP: Record<DialerMode, string> = {
  preview: "An agent reviews each contact and dials manually. Nothing is auto-dialed.",
  progressive: "One call per free agent slot. Never overdials.",
  power: "A fixed number of calls per free slot (the pacing ratio).",
  predictive: "Ratio follows the observed answer rate and backs off as the abandon rate nears its cap.",
}

const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
]

export function DialerSettingsForm({ campaignId, canManage }: { campaignId: string; canManage: boolean }) {
  const qc = useQueryClient()
  const { currentTenant } = useAuthStore()
  const query = useQuery({
    queryKey: ["tp-dialer-settings", campaignId],
    queryFn: () => apiGetDialerSettings(campaignId),
  })
  const users = useQuery({ queryKey: ["tp-users", currentTenant?.id], queryFn: apiGetUsers, enabled: !!currentTenant?.id })

  const [form, setForm] = useState<DialerSettingsInput | null>(null)
  const [retry, setRetry] = useState("")
  const [dailyLimit, setDailyLimit] = useState("")

  useEffect(() => {
    if (!query.data) return
    const { configured: _c, id: _i, campaign_id: _cid, ...rest } = query.data
    void _c
    void _i
    void _cid
    setForm(rest)
    setRetry(rest.retry_schedule_minutes.join(", "))
    setDailyLimit(rest.daily_call_limit?.toString() ?? "")
  }, [query.data])

  const save = useMutation({
    mutationFn: (input: DialerSettingsInput) => apiPutDialerSettings(campaignId, input),
    onSuccess: () => {
      toast.success("Dialer settings saved")
      qc.invalidateQueries({ queryKey: ["tp-dialer-settings", campaignId] })
    },
    onError: (err) => toast.error("Could not save settings", { description: getApiErrorMessage(err) }),
  })

  if (!form) {
    return (
      <Panel>
        <ListState isLoading={query.isLoading} error={query.error} isEmpty={false} emptyTitle="">
          <span />
        </ListState>
      </Panel>
    )
  }

  const set = <K extends keyof DialerSettingsInput>(key: K, value: DialerSettingsInput[K]) =>
    setForm((f) => (f ? { ...f, [key]: value } : f))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const minutes = retry
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number)
    if (minutes.some((m) => !Number.isInteger(m) || m < 1)) return toast.error("Retry schedule must be whole minutes, e.g. 60, 240, 1440")
    save.mutate({
      ...form,
      retry_schedule_minutes: minutes,
      daily_call_limit: dailyLimit.trim() ? Number(dailyLimit) : null,
    })
  }

  const disabled = !canManage

  return (
    <Panel className="p-4">
      <form onSubmit={submit} className="space-y-5">
        {!query.data?.configured && (
          <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700">
            This campaign has no dialer settings yet and runs with the default sequential sender. Save to enable paced
            dialing, call windows and retries.
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Dialer mode" hint={MODE_HELP[form.mode]} className="sm:col-span-3">
            <NativeSelect value={form.mode} disabled={disabled} onChange={(e) => set("mode", e.target.value as DialerMode)}>
              <option value="preview">Preview</option>
              <option value="progressive">Progressive</option>
              <option value="power">Power</option>
              <option value="predictive">Predictive</option>
            </NativeSelect>
          </Field>
          <Field label="Pacing ratio" hint="Used by power mode">
            <Input type="number" step="0.1" min={1} max={10} disabled={disabled || form.mode !== "power"} value={form.pacing_ratio} onChange={(e) => set("pacing_ratio", Number(e.target.value))} className="text-xs" />
          </Field>
          <Field label="Max concurrent calls">
            <Input type="number" min={1} max={200} disabled={disabled} value={form.max_concurrent} onChange={(e) => set("max_concurrent", Number(e.target.value))} className="text-xs" />
          </Field>
          <Field label="Abandon-rate cap (%)" hint="Overdialing stops at this share of answered calls">
            <Input type="number" step="0.5" min={0} max={50} disabled={disabled} value={Math.round(form.abandon_rate_cap * 1000) / 10} onChange={(e) => set("abandon_rate_cap", Number(e.target.value) / 100)} className="text-xs" />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Default timezone" hint="Used when a contact has no timezone or recognizable country code">
            <Input list="tp-timezones" disabled={disabled} value={form.default_timezone} onChange={(e) => set("default_timezone", e.target.value)} className="text-xs" />
            <datalist id="tp-timezones">
              {TIMEZONES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
          <Field label="Call window start">
            <Input type="time" disabled={disabled} value={form.call_window_start} onChange={(e) => set("call_window_start", e.target.value)} className="text-xs" />
          </Field>
          <Field label="Call window end">
            <Input type="time" disabled={disabled} value={form.call_window_end} onChange={(e) => set("call_window_end", e.target.value)} className="text-xs" />
          </Field>
          <Field label="Quiet hours start" hint="No calls from here (contact's local time)">
            <Input type="time" disabled={disabled} value={form.quiet_hours_start} onChange={(e) => set("quiet_hours_start", e.target.value)} className="text-xs" />
          </Field>
          <Field label="Quiet hours end" hint="TRAI default is 21:00 to 09:00">
            <Input type="time" disabled={disabled} value={form.quiet_hours_end} onChange={(e) => set("quiet_hours_end", e.target.value)} className="text-xs" />
          </Field>
          <Field label="Daily call limit" hint="Empty for unlimited">
            <Input type="number" min={1} disabled={disabled} value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} className="text-xs" />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Max attempts per contact">
            <Input type="number" min={1} max={20} disabled={disabled} value={form.max_attempts} onChange={(e) => set("max_attempts", Number(e.target.value))} className="text-xs" />
          </Field>
          <Field label="Retry schedule (minutes)" hint="Delay before attempt 2, 3, ...; the last value repeats">
            <Input disabled={disabled} value={retry} onChange={(e) => setRetry(e.target.value)} className="font-mono text-xs" />
          </Field>
          <Field label="Route qualified leads to" hint="Becomes the CRM lead owner (or ticket assignee)">
            <NativeSelect disabled={disabled} value={form.route_qualified_to_user_id ?? ""} onChange={(e) => set("route_qualified_to_user_id", e.target.value || null)}>
              <option value="">Unassigned</option>
              {(users.data ?? [])
                .filter((u) => u.status === "active")
                .map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.full_name}
                  </option>
                ))}
            </NativeSelect>
          </Field>
        </div>

        {canManage && (
          <Button type="submit" className={primaryBtn} disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save dialer settings"}
          </Button>
        )}
      </form>
    </Panel>
  )
}
