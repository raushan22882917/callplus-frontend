"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Network, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiListAiAgents,
  ivrMenusApi,
  queuesApi,
  ringGroupsApi,
  type IvrMenu,
} from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { IvrMenuDialog, ACTION_LABELS } from "@/components/telephony_plus/ivr-menu-dialog"
import { ListState, PageHeader, Panel, primaryBtn } from "@/components/telephony_plus/common"

export default function IvrPage() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("settings.manage")
  const enabled = !!currentTenant?.id

  const menus = useQuery({ queryKey: ["ivr-menus", currentTenant?.id], queryFn: ivrMenusApi.list, enabled })
  const queues = useQuery({ queryKey: ["tp-queues", currentTenant?.id], queryFn: queuesApi.list, enabled })
  const groups = useQuery({ queryKey: ["tp-ring-groups", currentTenant?.id], queryFn: ringGroupsApi.list, enabled })
  const agents = useQuery({ queryKey: ["ai-agents-simple", currentTenant?.id], queryFn: apiListAiAgents, enabled })

  const [editing, setEditing] = useState<IvrMenu | null>(null)
  const [open, setOpen] = useState(false)

  const remove = useMutation({
    mutationFn: ivrMenusApi.remove,
    onSuccess: () => {
      toast.success("IVR menu deleted")
      qc.invalidateQueries({ queryKey: ["ivr-menus"] })
    },
    onError: (err) => toast.error("Could not delete menu", { description: getApiErrorMessage(err) }),
  })

  const toggle = useMutation({
    mutationFn: (m: IvrMenu) => ivrMenusApi.update(m.id, { is_active: !m.is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ivr-menus"] }),
    onError: (err) => toast.error("Could not update menu", { description: getApiErrorMessage(err) }),
  })

  const list = menus.data ?? []
  const nameOf = (m: IvrMenu, digit: string) => {
    const a = m.options[digit]
    const pool =
      a.action === "queue" ? queues.data : a.action === "ring_group" ? groups.data : a.action === "ai_agent" ? agents.data : a.action === "submenu" ? list : undefined
    const target = pool?.find((t) => t.id === a.target_id)?.name
    return a.label || target || a.number || ACTION_LABELS[a.action]
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="IVR menus"
        description="Menus that send callers to an AI agent, a queue or a number when they press a key."
        actions={
          canManage && (
            <Button
              size="sm"
              className={primaryBtn}
              onClick={() => {
                setEditing(null)
                setOpen(true)
              }}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" /> New menu
            </Button>
          )
        }
      />

      <Panel>
        <ListState
          isLoading={menus.isLoading}
          error={menus.error}
          isEmpty={list.length === 0}
          emptyTitle="No IVR menus yet"
          emptyHint="Create a menu and attach it to one of your numbers; numbers without a menu keep going straight to their AI agent."
        >
          <ul className="divide-y divide-stone-100">
            {list.map((m) => (
              <li key={m.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Network className="h-4 w-4 text-emerald-600" />
                      <span className="font-semibold text-stone-900">{m.name}</span>
                      <Badge variant={m.is_active ? "success" : "secondary"}>{m.is_active ? "Active" : "Paused"}</Badge>
                      {m.number ? (
                        <span className="font-mono text-xs text-stone-500">{m.number}</span>
                      ) : (
                        <Badge variant="warning">No number attached</Badge>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-stone-500">{m.greeting_text}</p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" className="text-xs" onClick={() => toggle.mutate(m)}>
                        {m.is_active ? "Pause" : "Activate"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${m.name}`}
                        onClick={() => {
                          setEditing(m)
                          setOpen(true)
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-stone-500 hover:text-red-600"
                        aria-label={`Delete ${m.name}`}
                        onClick={() => {
                          if (confirm(`Delete IVR menu "${m.name}"?`)) remove.mutate(m.id)
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(m.options)
                    .sort()
                    .map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 px-2 py-1 text-xs"
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-primary font-mono text-[11px] text-white ">
                          {d}
                        </span>
                        <span className="text-stone-500">{ACTION_LABELS[m.options[d].action]}</span>
                        <span className="font-medium text-stone-800">{nameOf(m, d)}</span>
                      </span>
                    ))}
                  {Object.keys(m.options).length === 0 && <span className="text-xs text-stone-500">No digit options</span>}
                </div>
              </li>
            ))}
          </ul>
        </ListState>
      </Panel>

      <IvrMenuDialog
        open={open}
        onOpenChange={setOpen}
        menu={editing}
        menus={list}
        queues={queues.data ?? []}
        ringGroups={groups.data ?? []}
        agents={agents.data ?? []}
      />
    </div>
  )
}
