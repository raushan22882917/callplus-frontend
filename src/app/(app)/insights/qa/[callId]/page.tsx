"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, RefreshCw } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiGetQAScore, apiListScorecards, apiRescoreCall } from "@/lib/api/insights"
import { formatDate } from "@/lib/utils"
import { Panel, QueryState, ScoreValue, SeverityBadge } from "@/components/insights/bits"
import { useState } from "react"

export default function QADetailPage() {
  const { callId } = useParams<{ callId: string }>()
  const queryClient = useQueryClient()
  const [scorecardId, setScorecardId] = useState<string>("default")

  const score = useQuery({ queryKey: ["insights", "qa-score", callId], queryFn: () => apiGetQAScore(callId), retry: false })
  const scorecards = useQuery({ queryKey: ["insights", "scorecards"], queryFn: apiListScorecards })
  const rescore = useMutation({
    mutationFn: () => apiRescoreCall(callId, scorecardId === "default" ? null : scorecardId),
    onSuccess: (data) => {
      queryClient.setQueryData(["insights", "qa-score", callId], data)
      queryClient.invalidateQueries({ queryKey: ["insights", "qa-scores"] })
      toast.success("Call rescored")
    },
    onError: (err) => toast.error("Could not rescore", { description: getApiErrorMessage(err) }),
  })

  const usedCard = scorecards.data?.find((c) => c.id === score.data?.scorecard_id)

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <Link href="/insights" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to insights
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Call QA</h1>
          <p className="text-sm text-muted-foreground">
            <Link href={`/calls/${callId}`} className="hover:underline">View call and transcript</Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={scorecardId} onValueChange={setScorecardId}>
            <SelectTrigger className="w-52" aria-label="Scorecard"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default scorecard</SelectItem>
              {scorecards.data?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => rescore.mutate()} disabled={rescore.isPending}>
            {rescore.isPending ? <Spinner className="mr-1.5 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-1.5 h-4 w-4" />}
            {score.data ? "Rescore" : "Score now"}
          </Button>
        </div>
      </div>

      <QueryState query={score} emptyText="This call has not been scored yet. Use Score now.">
        {(s) => (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                ["Overall", s.overall],
                ["Compliance", s.compliance],
                ["Communication", s.communication],
                ["Resolution", s.resolution],
                ["Sales", s.sales],
              ].map(([label, value]) => (
                <div key={label as string} className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <ScoreValue value={value as number | null} className="text-3xl" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Scored {formatDate(s.scored_at)}</span>
              <Badge variant={s.llm_used ? "info" : "warning"}>{s.llm_used ? "AI + rules" : "Rules only (AI unavailable)"}</Badge>
              <span>Scorecard: {usedCard?.name ?? "built-in rules"}</span>
            </div>
            {s.summary && <p className="rounded-lg border bg-muted/30 p-3 text-sm">{s.summary}</p>}
            <Panel title={`Problems (${s.problems.length})`}>
              {s.problems.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No problems found.</p>
              ) : (
                <ul className="space-y-3">
                  {s.problems.map((p, i) => (
                    <li key={i} className="rounded-lg border p-3">
                      <div className="flex items-center gap-2">
                        <SeverityBadge severity={p.severity} />
                        <span className="text-sm font-medium">{p.message}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{p.source === "llm" ? "AI" : "rule"}</span>
                      </div>
                      {p.evidence && <p className="mt-2 border-l-2 pl-3 text-sm italic text-muted-foreground">&ldquo;{p.evidence}&rdquo;</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </QueryState>
    </div>
  )
}
