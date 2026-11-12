"use client"

import Link from "next/link"
import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QueryState } from "@/components/insights/bits"
import { apiSearchTranscripts } from "@/lib/api/insights"
import { formatDate } from "@/lib/utils"

import { PageTitle } from "@/components/app/page-header"
export default function TranscriptSearchPage() {
  const [input, setInput] = useState("")
  const [term, setTerm] = useState("")
  const query = useQuery({
    queryKey: ["insights", "search", term],
    queryFn: () => apiSearchTranscripts(term),
    enabled: term.length >= 2,
  })

  return (
    <div className="max-w-4xl space-y-6">
      <div className="min-w-0 flex-1"><PageTitle back={{ href: "/insights", label: "Insights" }} title="Transcript search" description="Find calls where a word or phrase was said, by the caller or the agent." /></div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setTerm(input.trim())
        }}
      >
        <Input aria-label="Search transcripts" placeholder='e.g. "refund", "cancel my plan"' value={input} onChange={(e) => setInput(e.target.value)} minLength={2} />
        <Button type="submit" disabled={input.trim().length < 2}><Search className="mr-1.5 h-4 w-4" /> Search</Button>
      </form>
      {term.length < 2 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Type at least 2 characters and press Search.</p>
      ) : (
        <QueryState query={query} isEmpty={(d) => d.length === 0} emptyText={`No calls mention "${term}".`}>
          {(hits) => (
            <ul className="space-y-3">
              {hits.map((h) => (
                <li key={h.call_id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Link href={`/calls/${h.call_id}`} className="font-medium hover:underline">{h.customer_name ?? h.from_number ?? "Unknown caller"}</Link>
                    <span className="text-xs text-muted-foreground">{formatDate(h.created_at)} · {h.direction}</span>
                    {h.outcome && <Badge variant="outline">{h.outcome.replace(/_/g, " ")}</Badge>}
                    <span className="ml-auto text-xs text-muted-foreground">{h.match_count} matching {h.match_count === 1 ? "line" : "lines"}</span>
                  </div>
                  {h.snippet && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      <span className="mr-1.5 font-medium capitalize text-foreground">{h.speaker}:</span>
                      {h.snippet.before}
                      <mark className="rounded bg-yellow-300/60 px-0.5 text-foreground">{h.snippet.match}</mark>
                      {h.snippet.after}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      )}
    </div>
  )
}
