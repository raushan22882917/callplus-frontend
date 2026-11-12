"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileUp, Globe, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/api/client"
import { apiGetKnowledgeControls, apiSetKnowledgeControl, type KnowledgeControl } from "@/lib/api/guardrails"
import {
  KNOWLEDGE_FILE_TYPES,
  KNOWLEDGE_MAX_BYTES,
  apiCreateKnowledgeDocument,
  apiCreateKnowledgeSource,
  apiDeleteKnowledgeDocument,
  apiDeleteKnowledgeSource,
  apiListKnowledgeDocuments,
  apiListKnowledgeSources,
  apiResyncKnowledgeSource,
  apiUpdateKnowledgeSource,
  apiUploadKnowledgeDocument,
  type KnowledgeDocument,
  type KnowledgeSource,
} from "@/lib/api/knowledge"
import { useAuthStore } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import { KnowledgeSearchTester } from "@/components/channels/knowledge-search-tester"

type AddMode = "paste" | "file" | "site"

const MODES: { id: AddMode; label: string }[] = [
  { id: "paste", label: "Paste text" },
  { id: "file", label: "Upload a file" },
  { id: "site", label: "Read a website" },
]

function passages(n: number) {
  return `${n} passage${n === 1 ? "" : "s"}`
}

function inChat(control: KnowledgeControl | undefined) {
  if (!control) return true
  return control.enabled && control.visibility === "customer"
}

function usageNote(controls: Array<KnowledgeControl | undefined>) {
  if (controls.length === 0 || controls.every((c) => c === undefined || (c.enabled && c.visibility === "customer"))) return ""
  if (controls.every((c) => c && !c.enabled)) return " · Not used"
  return " · Phone agents only"
}

function savedLine(doc: KnowledgeDocument) {
  return `${doc.title} is ready. Split into ${passages(doc.chunk_count)}.`
}

/** Documents the website chat can answer from, plus a way to add more. */
export function WidgetLibrary({
  heading = "What the chat knows",
  note = "Use documents you already have, or add new ones. Each document is split into passages of about 800 characters, overlapping a little so a sentence on a boundary stays whole. A question searches those passages.",
}: {
  heading?: string
  note?: string
} = {}) {
  const qc = useQueryClient()
  const canEdit = useAuthStore((s) => s.hasPermission("agents.manage"))
  const [mode, setMode] = React.useState<AddMode>("paste")
  const [title, setTitle] = React.useState("")
  const [content, setContent] = React.useState("")
  const [file, setFile] = React.useState<File | null>(null)
  const [fileTitle, setFileTitle] = React.useState("")
  const [site, setSite] = React.useState("")
  const [pageLimit, setPageLimit] = React.useState(50)
  const [pendingRemove, setPendingRemove] = React.useState<string | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const docs = useQuery({
    queryKey: ["knowledge-documents"],
    queryFn: apiListKnowledgeDocuments,
    refetchInterval: (q) => (q.state.data?.some((d) => d.status === "processing") ? 3000 : false),
  })
  const sources = useQuery({
    queryKey: ["knowledge-sources"],
    queryFn: apiListKnowledgeSources,
    refetchInterval: (q) => (q.state.data?.some((s) => s.status === "queued" || s.status === "crawling") ? 3000 : false),
  })
  const controls = useQuery({ queryKey: ["guardrail-knowledge"], queryFn: apiGetKnowledgeControls })

  const seenSources = React.useRef("")
  React.useEffect(() => {
    const now = (sources.data ?? []).map((s) => `${s.id}:${s.status}:${s.pages_done}`).join("|")
    if (seenSources.current && seenSources.current !== now) {
      qc.invalidateQueries({ queryKey: ["knowledge-documents"] })
      qc.invalidateQueries({ queryKey: ["guardrail-knowledge"] })
    }
    seenSources.current = now
  }, [sources.data, qc])

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["knowledge-documents"] })
    qc.invalidateQueries({ queryKey: ["knowledge-sources"] })
    qc.invalidateQueries({ queryKey: ["guardrail-knowledge"] })
  }

  const controlFor = (id: string) => controls.data?.find((c) => c.document_id === id)
  const rows = docs.data ?? []
  const loose = rows.filter((d) => !d.source_id)
  const bySource = new Map<string, KnowledgeDocument[]>()
  for (const doc of rows) {
    if (!doc.source_id) continue
    const list = bySource.get(doc.source_id) ?? []
    list.push(doc)
    bySource.set(doc.source_id, list)
  }
  const chatCount = rows.filter((d) => inChat(controlFor(d.id))).length
  const passageCount = rows.reduce((sum, d) => sum + d.chunk_count, 0)

  const setChat = useMutation({
    mutationFn: (v: { ids: string[]; on: boolean }) =>
      Promise.all(v.ids.map((id) => apiSetKnowledgeControl(id, { enabled: true, visibility: v.on ? "customer" : "internal" }))),
    onSuccess: refresh,
    onError: (e) => toast.error("Could not update that document", { description: getApiErrorMessage(e) }),
  })

  const createText = useMutation({
    mutationFn: () => apiCreateKnowledgeDocument(title.trim(), content.trim()),
    onSuccess: (doc) => {
      toast.success(savedLine(doc))
      setTitle("")
      setContent("")
      refresh()
    },
    onError: (e) => toast.error("Could not save that text", { description: getApiErrorMessage(e) }),
  })

  const upload = useMutation({
    mutationFn: () => apiUploadKnowledgeDocument(file as File, fileTitle.trim() || undefined),
    onSuccess: (doc) => {
      toast.success(savedLine(doc))
      setFile(null)
      setFileTitle("")
      if (fileRef.current) fileRef.current.value = ""
      refresh()
    },
    onError: (e) => toast.error("Could not read that file", { description: getApiErrorMessage(e) }),
  })

  const addSite = useMutation({
    mutationFn: () => apiCreateKnowledgeSource(site.trim(), pageLimit),
    onSuccess: () => {
      toast.success("Reading that website. Each page is split into passages as it comes in.")
      setSite("")
      refresh()
    },
    onError: (e) => toast.error("Could not start reading that website", { description: getApiErrorMessage(e) }),
  })

  const removeDoc = useMutation({
    mutationFn: apiDeleteKnowledgeDocument,
    onSuccess: () => {
      setPendingRemove(null)
      refresh()
    },
    onError: (e) => toast.error("Could not remove that document", { description: getApiErrorMessage(e) }),
  })

  const removeSource = useMutation({
    mutationFn: apiDeleteKnowledgeSource,
    onSuccess: () => {
      setPendingRemove(null)
      toast.success("Removed the website and the pages that came from it.")
      refresh()
    },
    onError: (e) => toast.error("Could not remove that website", { description: getApiErrorMessage(e) }),
  })

  const resync = useMutation({
    mutationFn: apiResyncKnowledgeSource,
    onSuccess: refresh,
    onError: (e) => toast.error("Could not read that website again", { description: getApiErrorMessage(e) }),
  })

  const weekly = useMutation({
    mutationFn: (v: { id: string; on: boolean }) => apiUpdateKnowledgeSource(v.id, v.on),
    onSuccess: refresh,
    onError: (e) => toast.error("Could not update the weekly refresh", { description: getApiErrorMessage(e) }),
  })

  const fileTooBig = file != null && file.size > KNOWLEDGE_MAX_BYTES
  const siteSources = sources.data ?? []

  return (
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <p className="text-[13px] font-medium">{heading}</p>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">{note}</p>
        {rows.length > 0 && (
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {rows.length} document{rows.length === 1 ? "" : "s"} · {passages(passageCount)} · {chatCount} used by the chat
          </p>
        )}
      </div>

      {docs.isLoading || sources.isLoading ? (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Spinner className="h-3.5 w-3.5 animate-spin" /> Loading your documents…
        </p>
      ) : docs.isError ? (
        <p role="alert" className="text-[13px] text-red-600">
          {getApiErrorMessage(docs.error, "Could not load your documents")}
        </p>
      ) : (
        <ul className="divide-y divide-border" aria-label="Knowledge documents">
          {loose.map((doc) => (
            <DocumentRow
              key={doc.id}
              doc={doc}
              used={inChat(controlFor(doc.id))}
              note={usageNote([controlFor(doc.id)])}
              canEdit={canEdit}
              busy={setChat.isPending || removeDoc.isPending}
              confirming={pendingRemove === doc.id}
              onUse={(on) => setChat.mutate({ ids: [doc.id], on })}
              onAskRemove={() => setPendingRemove(doc.id)}
              onCancelRemove={() => setPendingRemove(null)}
              onRemove={() => removeDoc.mutate(doc.id)}
            />
          ))}
          {siteSources.map((source) => (
            <SourceRow
              key={source.id}
              source={source}
              pages={bySource.get(source.id) ?? []}
              used={(bySource.get(source.id) ?? []).every((d) => inChat(controlFor(d.id)))}
              note={usageNote((bySource.get(source.id) ?? []).map((d) => controlFor(d.id)))}
              canEdit={canEdit}
              confirming={pendingRemove === source.id}
              busy={setChat.isPending || removeSource.isPending || resync.isPending || weekly.isPending}
              onUse={(on) => setChat.mutate({ ids: (bySource.get(source.id) ?? []).map((d) => d.id), on })}
              onWeekly={(on) => weekly.mutate({ id: source.id, on })}
              onResync={() => resync.mutate(source.id)}
              onAskRemove={() => setPendingRemove(source.id)}
              onCancelRemove={() => setPendingRemove(null)}
              onRemove={() => removeSource.mutate(source.id)}
            />
          ))}
          {rows.length === 0 && siteSources.length === 0 && (
            <li className="py-3 text-[13px] text-muted-foreground">Nothing here yet. Add prices, hours or policies below and the chat can answer from them.</li>
          )}
        </ul>
      )}

      {(rows.length > 0 || siteSources.length > 0) && <KnowledgeSearchTester canReindex={canEdit} />}

      {canEdit ? (
        <div className="space-y-3 border-t border-border pt-4">
          <div className="inline-flex rounded-md border border-input bg-card p-0.5" role="tablist" aria-label="How to add knowledge">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={cn("h-7 rounded px-3 text-[13px]", mode === m.id ? "bg-primary text-white" : "text-stone-600")}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode === "paste" && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (title.trim() && content.trim()) createText.mutate()
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="kb-title">Title</Label>
                <Input id="kb-title" value={title} maxLength={255} placeholder="Opening hours" onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kb-body">Text</Label>
                <Textarea id="kb-body" rows={5} value={content} maxLength={500_000} placeholder={"We are open 10 am to 8 pm, every day.\n\nA haircut is ₹400."} onChange={(e) => setContent(e.target.value)} />
              </div>
              <Button type="submit" size="sm" disabled={!title.trim() || !content.trim() || createText.isPending}>
                {createText.isPending ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : null}
                Save and split into passages
              </Button>
            </form>
          )}

          {mode === "file" && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (file && !fileTooBig) upload.mutate()
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="kb-file">File</Label>
                <Input
                  id="kb-file"
                  ref={fileRef}
                  type="file"
                  accept={KNOWLEDGE_FILE_TYPES}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <p className="text-[12.5px] text-muted-foreground">Text, Markdown, CSV, HTML, Word or PDF. Up to 10 MB. A scanned PDF with no text layer cannot be read.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kb-file-title">Title (optional)</Label>
                <Input id="kb-file-title" value={fileTitle} maxLength={255} placeholder="Uses the file name if you leave this blank" onChange={(e) => setFileTitle(e.target.value)} />
              </div>
              {fileTooBig ? <p role="alert" className="text-[12.5px] text-red-600">That file is over 10 MB.</p> : null}
              <Button type="submit" size="sm" disabled={!file || fileTooBig || upload.isPending}>
                {upload.isPending ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
                Upload and split into passages
              </Button>
            </form>
          )}

          {mode === "site" && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (site.trim()) addSite.mutate()
              }}
            >
              <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
                <div className="space-y-1.5">
                  <Label htmlFor="kb-site">Website address</Label>
                  <Input id="kb-site" value={site} placeholder="https://yoursite.com" onChange={(e) => setSite(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="kb-pages">Pages to read</Label>
                  <Input
                    id="kb-pages"
                    type="number"
                    min={1}
                    max={200}
                    value={pageLimit}
                    onChange={(e) => setPageLimit(Math.min(200, Math.max(1, Number(e.target.value) || 1)))}
                  />
                </div>
              </div>
              <p className="text-[12.5px] text-muted-foreground">Pages are read in the background and split the same way as a file. The weekly refresh picks up changes.</p>
              <Button type="submit" size="sm" disabled={!site.trim() || addSite.isPending}>
                {addSite.isPending ? <Spinner className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
                Read this website
              </Button>
            </form>
          )}
        </div>
      ) : (
        <p className="border-t border-border pt-3 text-[12.5px] text-muted-foreground">You can see these documents. Adding or removing them needs permission to manage agents.</p>
      )}
    </div>
  )
}

function DocumentRow({
  doc,
  used,
  note,
  canEdit,
  busy,
  confirming,
  onUse,
  onAskRemove,
  onCancelRemove,
  onRemove,
}: {
  doc: KnowledgeDocument
  used: boolean
  note: string
  canEdit: boolean
  busy: boolean
  confirming: boolean
  onUse: (on: boolean) => void
  onAskRemove: () => void
  onCancelRemove: () => void
  onRemove: () => void
}) {
  const kind = doc.source === "upload" ? "Uploaded file" : "Pasted text"
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium">{doc.title}</p>
        <p className="text-[12.5px] text-muted-foreground">
          {kind}
          {doc.status === "processing" ? " · Splitting into passages…" : doc.status === "failed" ? ` · ${doc.error || "Could not index this"}` : ` · ${passages(doc.chunk_count)}`}
          {note}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Switch aria-label={`Use ${doc.title} in the chat`} checked={used} disabled={!canEdit || busy} onCheckedChange={onUse} />
        {canEdit && !confirming ? (
          <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${doc.title}`} onClick={onAskRemove}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ) : null}
        {confirming ? (
          <span className="flex items-center gap-1">
            <Button type="button" size="sm" variant="outline" onClick={onCancelRemove}>Cancel</Button>
            <Button type="button" size="sm" variant="destructive" onClick={onRemove}>Remove</Button>
          </span>
        ) : null}
      </div>
    </li>
  )
}

function SourceRow({
  source,
  pages,
  used,
  note,
  canEdit,
  busy,
  confirming,
  onUse,
  onWeekly,
  onResync,
  onAskRemove,
  onCancelRemove,
  onRemove,
}: {
  source: KnowledgeSource
  pages: KnowledgeDocument[]
  used: boolean
  note: string
  canEdit: boolean
  busy: boolean
  confirming: boolean
  onUse: (on: boolean) => void
  onWeekly: (on: boolean) => void
  onResync: () => void
  onAskRemove: () => void
  onCancelRemove: () => void
  onRemove: () => void
}) {
  const reading = source.status === "queued" || source.status === "crawling"
  const total = pages.reduce((sum, d) => sum + d.chunk_count, 0)
  let status = `${pages.length} page${pages.length === 1 ? "" : "s"} · ${passages(total)}`
  if (reading) status = source.pages_found ? `Reading page ${source.pages_done} of ${source.pages_found}` : "Waiting to read the site"
  if (source.status === "failed") status = source.error || "Could not read this website"
  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium">{source.url}</p>
          <p className="text-[12.5px] text-muted-foreground">Website · {status}{note}</p>
        </div>
        <div className="flex items-center gap-2">
          {pages.length > 0 ? (
            <Switch aria-label={`Use pages from ${source.url} in the chat`} checked={used} disabled={!canEdit || busy} onCheckedChange={onUse} />
          ) : null}
          {canEdit ? (
            <Button type="button" size="sm" variant="ghost" aria-label={`Read ${source.url} again`} disabled={busy || reading} onClick={onResync}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          {canEdit && !confirming ? (
            <Button type="button" size="sm" variant="ghost" aria-label={`Remove ${source.url}`} onClick={onAskRemove}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          {confirming ? (
            <span className="flex items-center gap-1">
              <Button type="button" size="sm" variant="outline" onClick={onCancelRemove}>Cancel</Button>
              <Button type="button" size="sm" variant="destructive" onClick={onRemove}>Remove</Button>
            </span>
          ) : null}
        </div>
      </div>
      {canEdit ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-muted-foreground">Refresh this website every week</p>
          <Switch aria-label={`Refresh ${source.url} every week`} checked={source.resync_weekly} disabled={busy} onCheckedChange={onWeekly} />
        </div>
      ) : null}
    </li>
  )
}
