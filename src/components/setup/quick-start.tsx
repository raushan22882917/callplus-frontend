"use client"

import Link from "next/link"
import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, CheckCircle2, Rocket, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiCreateAIAgent, apiGetAIAgents, apiUpdateTenantMe } from "@/lib/api/endpoints"
import { apiCreateKnowledgeDocument } from "@/lib/api/knowledge"
import { type AgentTemplate } from "@/lib/agent-gallery"
import { MAX_FACTS_CHARS, factsOutline, quickStartPlan, searchTemplates } from "@/lib/quick-start"
import { useAuthStore } from "@/lib/stores/auth-store"

/** What has already been created, so pressing the button again after a failure only does what is left. */
interface Done {
  profile: boolean
  agentId: string | null
  knowledge: boolean
}

const NOTHING_DONE: Done = { profile: false, agentId: null, knowledge: false }

/**
 * Quick start for a workspace with no agent yet: pick the kind of business, type what the AI should know,
 * and get a draft agent, the business profile and a first knowledge document in one go. The agent is a
 * draft, so nothing reaches a caller until the owner has tried it and switched it on.
 */
export function QuickStart() {
  const qc = useQueryClient()
  const { currentTenant, hasPermission } = useAuthStore()
  const tid = currentTenant?.id
  const allowed = hasPermission("agents.manage")
  const agents = useQuery({ queryKey: ["ai-agents", tid], queryFn: apiGetAIAgents, enabled: !!tid && allowed })

  const [template, setTemplate] = useState<AgentTemplate | null>(null)
  const [search, setSearch] = useState("")
  const [business, setBusiness] = useState(currentTenant?.name ?? "")
  const [facts, setFacts] = useState("")
  const [done, setDone] = useState<Done>(NOTHING_DONE)
  const [finished, setFinished] = useState(false)

  const create = useMutation({
    mutationFn: async () => {
      if (!template) throw new Error("Pick a kind of business first.")
      const plan = quickStartPlan({
        template,
        business,
        facts,
        existingAgentNames: (agents.data ?? []).map((a) => a.name),
      })
      const progress = { ...done }
      try {
        if (!progress.profile) {
          await apiUpdateTenantMe({ name: business.trim() || currentTenant?.name, industry: plan.industry })
          progress.profile = true
        }
        if (!progress.agentId) progress.agentId = (await apiCreateAIAgent(plan.agent)).id
        if (!progress.knowledge && plan.knowledge) {
          await apiCreateKnowledgeDocument(plan.knowledge.title, plan.knowledge.content)
        }
        progress.knowledge = true
      } finally {
        setDone(progress)
      }
      return progress
    },
    onSuccess: () => {
      for (const key of ["ai-agents", "tenant-me", "knowledge"]) qc.invalidateQueries({ queryKey: [key] })
      setFinished(true)
      toast.success("Your AI agent is ready to try", { description: "It is saved as a draft until you switch it on." })
    },
    onError: (err) => toast.error("Setup stopped part-way", { description: getApiErrorMessage(err, "Press the button again to carry on from where it stopped.") }),
  })

  if (!allowed || (agents.data && agents.data.length > 0 && !finished)) return null

  if (finished && done.agentId) {
    return (
      <Card className="mb-6 border-emerald-200 bg-emerald-50/40 p-5" data-testid="quick-start-done">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Your AI agent is ready to try</h2>
              <p className="text-xs text-stone-600">
                It is saved as a draft: callers cannot reach it yet. Test it, then connect a phone number and switch it on.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm"><Link href={`/agents/${done.agentId}?tab=test`}>Test the agent</Link></Button>
              <Button asChild size="sm" variant="outline"><Link href="/phone-numbers">Connect a phone number</Link></Button>
              <Button asChild size="sm" variant="outline"><Link href="/agents">Add more teaching</Link></Button>
            </div>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="mb-6 border-stone-200 p-5" data-testid="quick-start">
      <div className="mb-4 flex items-center gap-2">
        <Rocket className="h-4 w-4 text-amber-600" />
        <h2 className="text-sm font-semibold text-stone-900">Quick start: your AI agent in two minutes</h2>
      </div>

      {!template ? (
        <div className="space-y-3">
          <p className="text-xs text-stone-600">What kind of business is this? We will write the agent for it; you can change anything afterwards.</p>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <Input aria-label="Search business types" className="pl-8" placeholder="Search: dentist, hotel, school, loan…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {searchTemplates(search).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTemplate(t)
                  setFacts(factsOutline(t))
                }}
                className="rounded-md border border-stone-200 p-3 text-left transition hover:border-amber-400 hover:bg-amber-50/40"
              >
                <span className="block text-sm font-medium text-stone-900">{t.label}</span>
                <span className="block text-xs text-stone-600">{t.summary}</span>
              </button>
            ))}
            {searchTemplates(search).length === 0 && <p className="text-xs text-stone-500">Nothing matches. Try a simpler word, or build an agent yourself on the Agents page.</p>}
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <button type="button" onClick={() => setTemplate(null)} className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800">
            <ArrowLeft className="h-3 w-3" /> {template.label}: choose a different type
          </button>
          <div className="space-y-1.5">
            <Label htmlFor="qs-business">Business name</Label>
            <Input id="qs-business" value={business} onChange={(e) => setBusiness(e.target.value)} required maxLength={120} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qs-facts">What should the AI know? (prices, timings, policies, common questions)</Label>
            <Textarea id="qs-facts" rows={8} maxLength={MAX_FACTS_CHARS} value={facts} onChange={(e) => setFacts(e.target.value)} />
            <p className="text-[11px] text-stone-500">Fill in after each colon. The AI answers only from what you write here, so it never makes up a price.</p>
          </div>
          <p className="text-xs text-stone-600">
            This creates: your business profile ({template.label}), the agent “{template.agentName}” as a draft, and a knowledge document from the text above.
          </p>
          <Button type="submit" disabled={create.isPending || !business.trim()}>
            {create.isPending ? "Setting up…" : done.agentId ? "Finish setting up" : "Create my AI agent"}
          </Button>
        </form>
      )}
    </Card>
  )
}
