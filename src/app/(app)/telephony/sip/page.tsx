"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiListAiAgents,
  ivrMenusApi,
  numberRoutingApi,
  queuesApi,
  ringGroupsApi,
  sipTrunksApi,
  type NumberRouting,
  type SipTrunk,
} from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { formatDate } from "@/lib/utils"
import { ListState, PageHeader, Panel, primaryBtn } from "@/components/telephony_plus/common"
import { NumberRoutingDialog, SipTrunkDialog } from "@/components/telephony_plus/sip-dialogs"

export default function SipPage() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManageTrunks = hasPermission("integrations.manage")
  const canManageRouting = hasPermission("settings.manage")
  const enabled = !!currentTenant?.id

  const trunks = useQuery({ queryKey: ["tp-sip", currentTenant?.id], queryFn: sipTrunksApi.list, enabled })
  const routing = useQuery({ queryKey: ["tp-number-routing", currentTenant?.id], queryFn: numberRoutingApi.list, enabled })
  const menus = useQuery({ queryKey: ["ivr-menus", currentTenant?.id], queryFn: ivrMenusApi.list, enabled })
  const queues = useQuery({ queryKey: ["tp-queues", currentTenant?.id], queryFn: queuesApi.list, enabled })
  const groups = useQuery({ queryKey: ["tp-ring-groups", currentTenant?.id], queryFn: ringGroupsApi.list, enabled })
  const agents = useQuery({ queryKey: ["ai-agents-simple", currentTenant?.id], queryFn: apiListAiAgents, enabled })

  const [tab, setTab] = useState("trunks")
  const [trunk, setTrunk] = useState<SipTrunk | null>(null)
  const [trunkOpen, setTrunkOpen] = useState(false)
  const [route, setRoute] = useState<NumberRouting | null>(null)
  const [routeOpen, setRouteOpen] = useState(false)

  const sync = useMutation({
    mutationFn: sipTrunksApi.sync,
    onSuccess: () => {
      toast.success("Trunk synced with Twilio")
      qc.invalidateQueries({ queryKey: ["tp-sip"] })
    },
    onError: (err) => {
      toast.error("Sync failed", { description: getApiErrorMessage(err) })
      qc.invalidateQueries({ queryKey: ["tp-sip"] })
    },
  })
  const delTrunk = useMutation({
    mutationFn: (id: string) => sipTrunksApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-sip"] }),
    onError: (err) => toast.error("Could not delete trunk", { description: getApiErrorMessage(err) }),
  })
  const delRoute = useMutation({
    mutationFn: numberRoutingApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-number-routing"] }),
    onError: (err) => toast.error("Could not delete routing", { description: getApiErrorMessage(err) }),
  })

  const targetName = (r: NumberRouting) => {
    const pool =
      r.target_type === "ivr" ? menus.data : r.target_type === "queue" ? queues.data : r.target_type === "ring_group" ? groups.data : agents.data
    return pool?.find((p) => p.id === r.target_id)?.name ?? "Unknown target"
  }

  const statusBadge = (t: SipTrunk) =>
    t.sync_status === "synced" ? (
      <Badge variant="success">synced</Badge>
    ) : t.sync_status === "failed" ? (
      <Badge variant="destructive">sync failed</Badge>
    ) : (
      <Badge variant="secondary">not synced</Badge>
    )

  return (
    <div className="space-y-6">
      <PageHeader
        title="SIP trunks"
        description="Connect your own phone system and send each number to the right place."
        actions={
          tab === "trunks"
            ? canManageTrunks && (
                <Button size="sm" className={primaryBtn} onClick={() => { setTrunk(null); setTrunkOpen(true) }}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> New trunk
                </Button>
              )
            : canManageRouting && (
                <Button size="sm" className={primaryBtn} onClick={() => { setRoute(null); setRouteOpen(true) }}>
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Route a number
                </Button>
              )
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="trunks">SIP trunks</TabsTrigger>
          <TabsTrigger value="routing">Number routing</TabsTrigger>
        </TabsList>

        <TabsContent value="trunks">
          <Panel>
            <ListState
              isLoading={trunks.isLoading}
              error={trunks.error}
              isEmpty={(trunks.data ?? []).length === 0}
              emptyTitle="No SIP trunks"
              emptyHint="Add a trunk, then sync it to create the Elastic SIP trunk on your connected Twilio account."
            >
              <ul className="divide-y divide-stone-100">
                {(trunks.data ?? []).map((t) => (
                  <li key={t.id} className="space-y-1.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-900">{t.label}</span>
                        <Badge variant="outline">{t.provider}</Badge>
                        {statusBadge(t)}
                        {!t.is_active && <Badge variant="secondary">inactive</Badge>}
                      </div>
                      {canManageTrunks && (
                        <div className="flex items-center gap-1">
                          {t.provider === "twilio" && (
                            <Button variant="outline" size="sm" className="text-xs" disabled={sync.isPending} onClick={() => sync.mutate(t.id)}>
                              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${sync.isPending && sync.variables === t.id ? "animate-spin" : ""}`} />
                              Sync to Twilio
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" aria-label={`Edit ${t.label}`} onClick={() => { setTrunk(t); setTrunkOpen(true) }}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${t.label}`}
                            className="text-stone-500 hover:text-red-600"
                            onClick={() => {
                              if (confirm(`Delete trunk "${t.label}"${t.twilio_trunk_sid ? " (also removes it from Twilio)" : ""}?`)) delTrunk.mutate(t.id)
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                    <p className="break-all font-mono text-xs text-stone-500">
                      {t.termination_uri}
                      {t.caller_id ? ` · caller ID ${t.caller_id}` : ""}
                    </p>
                    {t.sync_error && <p className="text-xs text-red-600">{t.sync_error}</p>}
                    {t.synced_at && <p className="text-[11px] text-stone-500">Last synced {formatDate(t.synced_at)}</p>}
                  </li>
                ))}
              </ul>
            </ListState>
          </Panel>
        </TabsContent>

        <TabsContent value="routing">
          <Panel>
            <ListState
              isLoading={routing.isLoading}
              error={routing.error}
              isEmpty={(routing.data ?? []).length === 0}
              emptyTitle="No numbers routed"
              emptyHint="Numbers without a mapping use their default AI agent."
            >
              <ul className="divide-y divide-stone-100">
                {(routing.data ?? []).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-semibold">{r.e164_number}</span>
                      {r.department && <Badge variant="info">{r.department}</Badge>}
                      <span className="text-stone-400">→</span>
                      <Badge variant="outline">{r.target_type.replace("_", " ")}</Badge>
                      <span className="font-medium">{targetName(r)}</span>
                    </div>
                    {canManageRouting && (
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" aria-label={`Edit routing for ${r.e164_number}`} onClick={() => { setRoute(r); setRouteOpen(true) }}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete routing for ${r.e164_number}`}
                          className="text-stone-500 hover:text-red-600"
                          onClick={() => {
                            if (confirm(`Remove routing for ${r.e164_number}?`)) delRoute.mutate(r.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </ListState>
          </Panel>
        </TabsContent>
      </Tabs>

      <SipTrunkDialog open={trunkOpen} onOpenChange={setTrunkOpen} item={trunk} />
      <NumberRoutingDialog
        open={routeOpen}
        onOpenChange={setRouteOpen}
        item={route}
        menus={menus.data ?? []}
        queues={queues.data ?? []}
        ringGroups={groups.data ?? []}
        agents={agents.data ?? []}
      />
    </div>
  )
}
