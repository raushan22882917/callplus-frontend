"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, ShieldCheck, Sparkles, Trash2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RuleDialog } from "@/components/guardrails/rule-dialog"
import { TemplatesDialog } from "@/components/guardrails/templates-dialog"
import { EventsTab } from "@/components/guardrails/events-tab"
import { KnowledgeTab } from "@/components/guardrails/knowledge-tab"
import { ApiErrorLike } from "@/lib/api/client"
import {
  apiCreateGuardrailRule,
  apiDeleteGuardrailRule,
  apiGetGuardrailAgents,
  apiGetGuardrailRules,
  apiUpdateGuardrailRule,
  GuardrailRule,
  GuardrailRuleInput,
  GuardrailTemplate,
  KIND_META,
} from "@/lib/api/guardrails"
import { useAuthStore } from "@/lib/stores/auth-store"

import { PageTitle } from "@/components/app/page-header"
type Draft = Partial<GuardrailRuleInput> & { id?: string }

function summarize(rule: GuardrailRule): string {
  const p = rule.params
  if (rule.kind === "max_discount_percent") return `Up to ${p.percent}% off`
  if (rule.kind === "working_hours") return `${p.start ?? "09:00"} to ${p.end ?? "18:00"} (${p.timezone ?? "Asia/Kolkata"})`
  if (Array.isArray(p.keywords) && p.keywords.length) return (p.keywords as string[]).join(", ")
  return rule.text || KIND_META[rule.kind].help
}

export default function GuardrailsPage() {
  const queryClient = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("agents.manage"))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>({})

  const rulesQuery = useQuery({ queryKey: ["guardrail-rules"], queryFn: apiGetGuardrailRules })
  const agentsQuery = useQuery({ queryKey: ["guardrail-agents"], queryFn: apiGetGuardrailAgents })
  const agents = agentsQuery.data ?? []
  const agentName = (id: string | null) => (id ? agents.find((a) => a.id === id)?.name ?? "Specific agent" : "All agents")

  const onError = (title: string) => (err: ApiErrorLike) =>
    toast.error(title, { description: getApiErrorMessage(err, "Check the values and try again.") })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["guardrail-rules"] })

  const saveMutation = useMutation({
    mutationFn: ({ id, data }: { id?: string; data: GuardrailRuleInput }) =>
      id ? apiUpdateGuardrailRule(id, data) : apiCreateGuardrailRule(data),
    onSuccess: () => {
      toast.success("Guardrail saved")
      setDialogOpen(false)
      refresh()
    },
    onError: onError("Could not save guardrail"),
  })
  const toggleMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => apiUpdateGuardrailRule(id, { enabled }),
    onSuccess: refresh,
    onError: onError("Could not update guardrail"),
  })
  const deleteMutation = useMutation({
    mutationFn: apiDeleteGuardrailRule,
    onSuccess: () => {
      toast.success("Guardrail deleted")
      refresh()
    },
    onError: onError("Could not delete guardrail"),
  })

  const openNew = (initial: Draft = {}) => {
    setDraft(initial)
    setDialogOpen(true)
  }
  const pickTemplate = (t: GuardrailTemplate) => {
    setTemplatesOpen(false)
    openNew({ kind: t.kind, text: t.text, params: t.params, priority: t.priority, ai_agent_id: null, enabled: true })
  }

  const rules = rulesQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Guardrails" description={<>Rules the AI must follow, when it hands over to a person, and which knowledge it may use.</>} />
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setTemplatesOpen(true)} className="text-xs">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Templates
            </Button>
            <Button size="sm" onClick={() => openNew()} className="text-xs">
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New guardrail
            </Button>
          </div>
        )}
      </div>

      <Tabs defaultValue="rules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="rules">Rules</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
        </TabsList>

        <TabsContent value="rules">
          <Card className="overflow-hidden">
            {rulesQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
                <Spinner className="h-5 w-5 animate-spin" />
                <span className="text-xs">Loading guardrails...</span>
              </div>
            ) : rulesQuery.isError ? (
              <p className="py-16 text-center text-xs text-red-600">Could not load guardrails.</p>
            ) : rules.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center text-muted-foreground">
                <ShieldCheck className="mb-3 h-10 w-10 stroke-1" />
                <p className="text-sm font-medium text-foreground">No guardrails yet</p>
                <p className="mt-1 max-w-sm text-xs">Start from a template or create your own rule.</p>
              </div>
            ) : (
              <ul className="divide-y">
                {rules.map((rule) => (
                  <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{KIND_META[rule.kind].label}</p>
                        <Badge variant="secondary" className="text-[10px]">{agentName(rule.ai_agent_id)}</Badge>
                        <span className="text-[10px] text-muted-foreground">priority {rule.priority}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{summarize(rule)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        aria-label={`Enable ${KIND_META[rule.kind].label}`}
                        checked={rule.enabled}
                        disabled={!canManage || toggleMutation.isPending}
                        onCheckedChange={(enabled) => toggleMutation.mutate({ id: rule.id, enabled })}
                      />
                      {canManage && (
                        <>
                          <Button variant="ghost" size="icon" aria-label="Edit guardrail" onClick={() => openNew(rule)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Delete guardrail"
                            onClick={() => {
                              if (confirm("Delete this guardrail?")) deleteMutation.mutate(rule.id)
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="events">
          <EventsTab />
        </TabsContent>
        <TabsContent value="knowledge">
          <KnowledgeTab />
        </TabsContent>
      </Tabs>

      <RuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={draft}
        agents={agents}
        saving={saveMutation.isPending}
        onSave={(id, data) => saveMutation.mutate({ id, data })}
      />
      <TemplatesDialog open={templatesOpen} onOpenChange={setTemplatesOpen} onPick={pickTemplate} />
    </div>
  )
}
