"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  forwardingApi,
  queuesApi,
  ringGroupsApi,
  type CallQueue,
  type ForwardingRule,
  type RingGroup,
} from "@/lib/api/telephony_plus"
import { useAuthStore } from "@/lib/stores/auth-store"
import { ListState, PageHeader, Panel, primaryBtn } from "@/components/telephony_plus/common"
import { CallTools } from "@/components/telephony_plus/call-tools"
import { ForwardingDialog, QueueDialog, RingGroupDialog } from "@/components/telephony_plus/routing-dialogs"

function RowActions({
  label,
  onEdit,
  onDelete,
}: {
  label: string
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" aria-label={`Edit ${label}`} onClick={onEdit}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Delete ${label}`}
        className="text-stone-500 hover:text-red-600"
        onClick={() => {
          if (confirm(`Delete ${label}?`)) onDelete()
        }}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}

export default function QueuesPage() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const canManage = hasPermission("settings.manage")
  const enabled = !!currentTenant?.id

  const queues = useQuery({ queryKey: ["tp-queues", currentTenant?.id], queryFn: queuesApi.list, enabled })
  const groups = useQuery({ queryKey: ["tp-ring-groups", currentTenant?.id], queryFn: ringGroupsApi.list, enabled })
  const rules = useQuery({ queryKey: ["tp-forwarding", currentTenant?.id], queryFn: forwardingApi.list, enabled })

  const [tab, setTab] = useState("queues")
  const [queueItem, setQueueItem] = useState<CallQueue | null>(null)
  const [queueOpen, setQueueOpen] = useState(false)
  const [groupItem, setGroupItem] = useState<RingGroup | null>(null)
  const [groupOpen, setGroupOpen] = useState(false)
  const [ruleItem, setRuleItem] = useState<ForwardingRule | null>(null)
  const [ruleOpen, setRuleOpen] = useState(false)

  const onDeleteError = (err: unknown) => toast.error("Could not delete", { description: getApiErrorMessage(err) })
  const delQueue = useMutation({
    mutationFn: queuesApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-queues"] }),
    onError: onDeleteError,
  })
  const delGroup = useMutation({
    mutationFn: ringGroupsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-ring-groups"] }),
    onError: onDeleteError,
  })
  const delRule = useMutation({
    mutationFn: forwardingApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tp-forwarding"] }),
    onError: onDeleteError,
  })

  const nameFor = (r: ForwardingRule) =>
    r.destination_type === "queue"
      ? queues.data?.find((q) => q.id === r.destination)?.name
      : r.destination_type === "ring_group"
        ? groups.data?.find((g) => g.id === r.destination)?.name
        : r.destination

  const addButton = (label: string, onClick: () => void) =>
    canManage && (
      <Button size="sm" className={primaryBtn} onClick={onClick}>
        <Plus className="mr-1.5 h-3.5 w-3.5" /> {label}
      </Button>
    )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Queues and routing"
        description="Hold queues, ring groups, forwarding and call parking."
        actions={
          tab === "queues"
            ? addButton("New queue", () => {
                setQueueItem(null)
                setQueueOpen(true)
              })
            : tab === "groups"
              ? addButton("New ring group", () => {
                  setGroupItem(null)
                  setGroupOpen(true)
                })
              : tab === "forwarding"
                ? addButton("New rule", () => {
                    setRuleItem(null)
                    setRuleOpen(true)
                  })
                : undefined
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="queues">Queues</TabsTrigger>
            <TabsTrigger value="groups">Ring groups</TabsTrigger>
            <TabsTrigger value="forwarding">Forwarding</TabsTrigger>
            <TabsTrigger value="tools">Parking &amp; masking</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="queues">
          <Panel>
            <ListState
              isLoading={queues.isLoading}
              error={queues.error}
              isEmpty={(queues.data ?? []).length === 0}
              emptyTitle="No queues yet"
              emptyHint="Queues hold callers with music and announce their position until a member picks up."
            >
              <ul className="divide-y divide-stone-100">
                {(queues.data ?? []).map((q) => (
                  <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-900">{q.name}</span>
                        <Badge variant="info">{q.strategy.replace("_", " ")}</Badge>
                        <Badge variant="secondary">max wait {q.max_wait_seconds}s</Badge>
                        <Badge variant="outline">overflow: {q.overflow_action.action.replace("_", " ")}</Badge>
                      </div>
                      <p className="font-mono text-xs text-stone-500">
                        {q.members.length ? q.members.join(", ") : "No members: callers cannot be picked up"}
                      </p>
                    </div>
                    {canManage && (
                      <RowActions
                        label={`queue ${q.name}`}
                        onEdit={() => {
                          setQueueItem(q)
                          setQueueOpen(true)
                        }}
                        onDelete={() => delQueue.mutate(q.id)}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </ListState>
          </Panel>
        </TabsContent>

        <TabsContent value="groups">
          <Panel>
            <ListState
              isLoading={groups.isLoading}
              error={groups.error}
              isEmpty={(groups.data ?? []).length === 0}
              emptyTitle="No ring groups yet"
              emptyHint="A ring group rings several phones for one extension."
            >
              <ul className="divide-y divide-stone-100">
                {(groups.data ?? []).map((g) => (
                  <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-stone-900">{g.name}</span>
                        <Badge variant="info">{g.strategy}</Badge>
                        <Badge variant="secondary">{g.timeout_seconds}s per ring</Badge>
                      </div>
                      <p className="font-mono text-xs text-stone-500">{g.members.join(", ")}</p>
                    </div>
                    {canManage && (
                      <RowActions
                        label={`ring group ${g.name}`}
                        onEdit={() => {
                          setGroupItem(g)
                          setGroupOpen(true)
                        }}
                        onDelete={() => delGroup.mutate(g.id)}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </ListState>
          </Panel>
        </TabsContent>

        <TabsContent value="forwarding">
          <Panel>
            <ListState
              isLoading={rules.isLoading}
              error={rules.error}
              isEmpty={(rules.data ?? []).length === 0}
              emptyTitle="No forwarding rules"
              emptyHint="Rules redirect a number's inbound calls before the IVR or AI agent answers."
            >
              <ul className="divide-y divide-stone-100">
                {(rules.data ?? []).map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono font-semibold">{r.number}</span>
                      <span className="text-stone-400">→</span>
                      <span className="font-medium">{nameFor(r) ?? r.destination}</span>
                      <Badge variant={r.condition === "always" ? "default" : "warning"}>
                        {r.condition === "always" ? "always" : "after hours"}
                      </Badge>
                      <Badge variant="outline">priority {r.priority}</Badge>
                      {!r.is_active && <Badge variant="secondary">paused</Badge>}
                    </div>
                    {canManage && (
                      <RowActions
                        label={`rule for ${r.number}`}
                        onEdit={() => {
                          setRuleItem(r)
                          setRuleOpen(true)
                        }}
                        onDelete={() => delRule.mutate(r.id)}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </ListState>
          </Panel>
        </TabsContent>

        <TabsContent value="tools">
          <CallTools />
        </TabsContent>
      </Tabs>

      <QueueDialog open={queueOpen} onOpenChange={setQueueOpen} item={queueItem} ringGroups={groups.data ?? []} />
      <RingGroupDialog open={groupOpen} onOpenChange={setGroupOpen} item={groupItem} />
      <ForwardingDialog open={ruleOpen} onOpenChange={setRuleOpen} item={ruleItem} queues={queues.data ?? []} ringGroups={groups.data ?? []} />
    </div>
  )
}
