"use client"

import { useEffect, useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { AlertTriangle, BookOpen, Languages, Lightbulb, Sparkles, ArrowRight, Copy } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import {
  apiCopilotSuggest,
  apiCopilotSummarize,
  type CopilotSuggestion,
  type CopilotSummary,
  type CopilotTurn,
} from "@/lib/api/insights"

interface CopilotPanelProps {
  /** Live call this panel assists; the server reads its transcript when no `conversation` is given. */
  callId?: string | null
  /** Conversation so far, if the caller already has it client-side. */
  conversation?: CopilotTurn[]
  /** Latest thing the caller said; the panel keeps its input in sync with it. */
  latestCallerText?: string
  /** Called when the agent clicks "Use reply". */
  onUseReply?: (text: string) => void
  className?: string
}

export function CopilotPanel({ callId, conversation, latestCallerText, onUseReply, className }: CopilotPanelProps) {
  const [callerText, setCallerText] = useState(latestCallerText ?? "")
  const [suggestion, setSuggestion] = useState<CopilotSuggestion | null>(null)
  const [summary, setSummary] = useState<CopilotSummary | null>(null)

  useEffect(() => {
    if (latestCallerText !== undefined) setCallerText(latestCallerText)
  }, [latestCallerText])

  const suggestMutation = useMutation({
    mutationFn: () =>
      apiCopilotSuggest({ caller_text: callerText.trim(), call_id: callId ?? null, conversation }),
    onSuccess: setSuggestion,
    onError: (err) => toast.error("Copilot unavailable", { description: getApiErrorMessage(err) }),
  })
  const summarizeMutation = useMutation({
    mutationFn: () => apiCopilotSummarize({ call_id: callId ?? null, conversation }),
    onSuccess: setSummary,
    onError: (err) => toast.error("Could not summarise", { description: getApiErrorMessage(err) }),
  })

  const canSummarize = !!callId || (conversation?.length ?? 0) > 0

  return (
    <div className={`flex flex-col gap-4 text-sm ${className ?? ""}`}>
      <div className="space-y-2">
        <label htmlFor="copilot-caller-text" className="text-xs font-medium text-muted-foreground">
          Caller said
        </label>
        <Textarea
          id="copilot-caller-text"
          value={callerText}
          onChange={(e) => setCallerText(e.target.value)}
          placeholder="Paste or type the caller's latest message"
          rows={3}
        />
        <div className="flex gap-2">
          <Button size="sm" onClick={() => suggestMutation.mutate()} disabled={!callerText.trim() || suggestMutation.isPending}>
            {suggestMutation.isPending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
            Suggest reply
          </Button>
          <Button size="sm" variant="outline" onClick={() => summarizeMutation.mutate()} disabled={!canSummarize || summarizeMutation.isPending}>
            {summarizeMutation.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Summarise call
          </Button>
        </div>
      </div>

      {suggestion && (
        <div className="space-y-3">
          {suggestion.compliance_warning && (
            <div role="alert" className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{suggestion.compliance_warning}</span>
            </div>
          )}
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Suggested reply</p>
            <p className="whitespace-pre-wrap">{suggestion.suggested_reply}</p>
            <div className="mt-2 flex gap-2">
              {onUseReply && (
                <Button size="sm" variant="secondary" onClick={() => onUseReply(suggestion.suggested_reply)}>
                  Use reply
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard?.writeText(suggestion.suggested_reply).then(
                    () => toast.success("Copied"),
                    () => toast.error("Could not copy")
                  )
                }}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {suggestion.intent && <Badge variant="info">Intent: {suggestion.intent}</Badge>}
          </div>
          {suggestion.next_action && (
            <p className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                <span className="font-medium">Next: </span>
                {suggestion.next_action}
              </span>
            </p>
          )}
          {suggestion.upsell_hint && (
            <p className="flex items-start gap-2">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                <span className="font-medium">Upsell: </span>
                {suggestion.upsell_hint}
              </span>
            </p>
          )}
          {suggestion.translation_en && (
            <p className="flex items-start gap-2 text-muted-foreground">
              <Languages className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <span className="font-medium">In English: </span>
                {suggestion.translation_en}
              </span>
            </p>
          )}
          {suggestion.knowledge_hits.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" /> Knowledge base
              </p>
              {suggestion.knowledge_hits.map((hit, i) => (
                <div key={`${hit.document_id}-${i}`} className="rounded-lg border p-2.5">
                  <p className="text-xs font-semibold">{hit.title}</p>
                  <p className="mt-1 line-clamp-4 text-xs text-muted-foreground">{hit.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {summary && (
        <div className="space-y-2 rounded-lg border p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Call summary</p>
            <Badge variant={summary.sentiment === "positive" ? "success" : summary.sentiment === "negative" ? "destructive" : "secondary"}>
              {summary.sentiment}
            </Badge>
          </div>
          <p>{summary.summary}</p>
          {summary.key_points.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
              {summary.key_points.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
          {summary.action_items.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Follow-ups</p>
              <ul className="list-disc space-y-0.5 pl-5">
                {summary.action_items.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
