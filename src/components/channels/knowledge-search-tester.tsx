"use client"

import * as React from "react"
import { useMutation } from "@tanstack/react-query"
import { Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiReindexKnowledge, apiSearchKnowledge, type KnowledgeSearchHit } from "@/lib/api/knowledge"

const VIA: Record<string, string> = { text: "Word match", vector: "Meaning match", both: "Word and meaning" }

/** Type a question, see which passages the AI would find. Managers can also rebuild the search index. */
export function KnowledgeSearchTester({ canReindex }: { canReindex: boolean }) {
  const [query, setQuery] = React.useState("")
  const [hits, setHits] = React.useState<KnowledgeSearchHit[] | null>(null)

  const search = useMutation({
    mutationFn: (q: string) => apiSearchKnowledge(q, 5),
    onSuccess: setHits,
    onError: (e) => toast.error(getApiErrorMessage(e, "Could not search your documents")),
  })

  const reindex = useMutation({
    mutationFn: apiReindexKnowledge,
    onSuccess: (r) =>
      toast.success(
        r.vector_search
          ? `Rebuilt search for ${r.passages_embedded} passage${r.passages_embedded === 1 ? "" : "s"}`
          : "Meaning-based search is not available here, so only word matching is used",
      ),
    onError: (e) => toast.error(getApiErrorMessage(e, "Could not rebuild the search")),
  })

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium">Test what the AI finds</p>
          <p className="text-[12.5px] text-muted-foreground">Ask a question a customer might ask and see which passages come back.</p>
        </div>
        {canReindex && (
          <Button type="button" size="sm" variant="ghost" disabled={reindex.isPending} onClick={() => reindex.mutate()}>
            {reindex.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Rebuild search
          </Button>
        )}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim()) search.mutate(query.trim())
        }}
      >
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={500}
          placeholder="What time do you open on Sunday?"
          aria-label="Question to test"
        />
        <Button type="submit" size="sm" disabled={!query.trim() || search.isPending}>
          {search.isPending ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          <span className="ml-1.5">Search</span>
        </Button>
      </form>
      {hits && (
        <ul className="space-y-2" aria-label="Matching passages">
          {hits.length === 0 ? (
            <li className="text-[13px] text-muted-foreground">Nothing matched. The AI would not find an answer to that in your documents.</li>
          ) : (
            hits.map((h) => (
              <li key={h.chunk_id ?? `${h.document_id}-${h.chunk_index}`} className="rounded-md border border-border p-3">
                <div className="flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                  <span className="truncate font-medium text-foreground">{h.title}</span>
                  <span className="shrink-0">{h.via ? VIA[h.via] : ""}</span>
                </div>
                <p className="mt-1 line-clamp-3 text-[12.5px] text-muted-foreground">{h.content}</p>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
