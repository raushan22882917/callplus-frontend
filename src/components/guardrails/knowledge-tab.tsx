"use client"

import { getApiErrorMessage } from "@/lib/api/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { BookOpen } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { ApiErrorLike } from "@/lib/api/client"
import { apiGetKnowledgeControls, apiSetKnowledgeControl, KnowledgeControl } from "@/lib/api/guardrails"
import { useAuthStore } from "@/lib/stores/auth-store"

const selectClass =
  "h-8 rounded-md border border-input bg-transparent px-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"

export function KnowledgeTab() {
  const queryClient = useQueryClient()
  const canManage = useAuthStore((s) => s.hasPermission("agents.manage"))
  const query = useQuery({ queryKey: ["guardrail-knowledge"], queryFn: apiGetKnowledgeControls })
  const mutation = useMutation({
    mutationFn: (v: { doc: KnowledgeControl; enabled: boolean; visibility: "customer" | "internal" }) =>
      apiSetKnowledgeControl(v.doc.document_id, { enabled: v.enabled, visibility: v.visibility }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["guardrail-knowledge"] }),
    onError: (err: ApiErrorLike) =>
      toast.error("Could not update document", { description: getApiErrorMessage(err, "Try again.") }),
  })
  const docs = query.data ?? []

  return (
    <Card className="overflow-hidden">
      <p className="border-b px-4 py-3 text-xs text-muted-foreground">
        Choose which knowledge documents the AI may search. Internal documents inform answers but are never quoted to callers.
      </p>
      {query.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Spinner className="h-5 w-5 animate-spin" />
          <span className="text-xs">Loading documents...</span>
        </div>
      ) : query.isError ? (
        <p className="py-16 text-center text-xs text-red-600">Could not load knowledge documents.</p>
      ) : docs.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center text-muted-foreground">
          <BookOpen className="mb-3 h-10 w-10 stroke-1" />
          <p className="text-sm font-medium text-foreground">No knowledge documents</p>
          <p className="mt-1 text-xs">Add documents to the knowledge base first.</p>
        </div>
      ) : (
        <ul className="divide-y">
          {docs.map((doc) => (
            <li key={doc.document_id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{doc.title}</p>
                <p className="text-xs text-muted-foreground">{doc.chunk_count} chunks</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  aria-label={`Visibility of ${doc.title}`}
                  value={doc.visibility}
                  disabled={!canManage || !doc.enabled || mutation.isPending}
                  onChange={(e) => mutation.mutate({ doc, enabled: doc.enabled, visibility: e.target.value as "customer" | "internal" })}
                  className={selectClass}
                >
                  <option value="customer">Customer-facing</option>
                  <option value="internal">Internal only</option>
                </select>
                <Switch
                  aria-label={`Allow AI to use ${doc.title}`}
                  checked={doc.enabled}
                  disabled={!canManage || mutation.isPending}
                  onCheckedChange={(enabled) => mutation.mutate({ doc, enabled, visibility: doc.visibility })}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
