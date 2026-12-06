"use client"

import { BookOpen } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { WidgetLibrary } from "@/components/channels/widget-library"
import { useAuthStore } from "@/lib/stores/auth-store"
import type { AIAgentTool } from "@/lib/types/api"
import { toolIsOn } from "./agent-tools"

/**
 * The agent's knowledge base: whether it answers from your documents, and the documents themselves.
 * Documents belong to the workspace, so every agent that has this switched on reads the same library.
 */
export function AgentKnowledgeTab({
  tools,
  toolsLoaded,
  saving,
  onToggle,
}: {
  tools: AIAgentTool[]
  toolsLoaded: boolean
  saving: boolean
  onToggle: (enabled: boolean) => void
}) {
  const canEdit = useAuthStore((s) => s.hasPermission("agents.manage"))
  const on = toolIsOn(tools, "search_knowledge_base")

  return (
    <div className="space-y-4">
      <Card className="border-stone-200 bg-card">
        <CardHeader className="border-b border-stone-200 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <BookOpen className="h-4 w-4 text-emerald-700" />
            Answer from the knowledge base
          </CardTitle>
          <CardDescription className="text-xs text-stone-500">
            When on, the agent looks up your documents before it answers a question about your business, and says so when it
            finds nothing instead of guessing. On phone calls the passages are looked up as the caller finishes speaking.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4 pt-4">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-stone-900">{on ? "On for this agent" : "Off for this agent"}</p>
            <p className="mt-0.5 text-xs text-stone-500">
              The documents below are shared by every agent in your workspace, and by the website chat and email replies.
            </p>
          </div>
          <Switch
            checked={on}
            disabled={!canEdit || !toolsLoaded || saving}
            onCheckedChange={onToggle}
            aria-label="Answer from the knowledge base"
          />
        </CardContent>
      </Card>

      {!on && (
        <p role="status" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          This agent will not read the documents below until you turn the switch on.
        </p>
      )}

      <Card className="border-stone-200 bg-card p-4">
        <WidgetLibrary
          heading="Documents the agent can read"
          note="Paste text, upload a file or read a website. Each document is cut into short passages along its headings, and a question finds the passages that answer it. Use “Try a question” to see what the agent would find."
        />
      </Card>
    </div>
  )
}
