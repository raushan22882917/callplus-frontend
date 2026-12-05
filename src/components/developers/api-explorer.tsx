"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AlertTriangle, Copy, FlaskConical, KeyRound, Search, Send, Wallet } from "lucide-react"
import { toast } from "sonner"
import { apiGetPublicOpenApi } from "@/lib/api/developer-explorer"
import { API_BASE_URL, getApiErrorMessage } from "@/lib/api/client"
import {
  type Operation,
  type OpenApiSpec,
  type SentResponse,
  apiOrigin,
  buildUrl,
  curlSnippet,
  exampleBody,
  filterGroups,
  groupOperations,
  jsSnippet,
  keyMode,
  missingPathParams,
  pythonSnippet,
  resolveSchema,
  sendRequest,
  spendsMoney,
} from "@/lib/openapi-explorer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const METHOD_STYLE: Record<string, string> = {
  get: "bg-sky-50 text-sky-700 border-sky-200",
  post: "bg-emerald-50 text-emerald-700 border-emerald-200",
  put: "bg-amber-50 text-amber-800 border-amber-200",
  patch: "bg-amber-50 text-amber-800 border-amber-200",
  delete: "bg-red-50 text-red-700 border-red-200",
}

function MethodTag({ method }: { method: string }) {
  return (
    <span className={cn("inline-block w-14 shrink-0 rounded border px-1 text-center font-mono text-[10px] font-semibold uppercase", METHOD_STYLE[method])}>
      {method}
    </span>
  )
}

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text)
  toast.success(`${label} copied`)
}

export function ApiExplorer() {
  const specQuery = useQuery({ queryKey: ["developer-openapi"], queryFn: apiGetPublicOpenApi, staleTime: 5 * 60_000, retry: false })
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState("")

  const groups = useMemo(() => (specQuery.data ? groupOperations(specQuery.data) : []), [specQuery.data])
  const visible = useMemo(() => filterGroups(groups, query), [groups, query])
  const all = useMemo(() => groups.flatMap((g) => g.operations), [groups])
  const selected = all.find((o) => o.id === selectedId) ?? all.find((o) => o.id === "post /api/v1/calls") ?? all[0]
  const mode = keyMode(apiKey.trim())

  if (specQuery.isLoading) return <Spinner className="h-5 w-5 animate-spin text-stone-400" />
  if (specQuery.error || !specQuery.data)
    return (
      <Card className="border-amber-200 bg-amber-50/50 p-6 text-xs text-amber-800">
        Could not load the API reference: {getApiErrorMessage(specQuery.error)}
      </Card>
    )

  return (
    <div className="space-y-4">
      <Card className="space-y-3 border border-border p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[260px] flex-1 space-y-1.5">
            <Label htmlFor="explorer-key" className="flex items-center gap-1.5 text-xs">
              <KeyRound className="h-3.5 w-3.5" /> API key to send requests with
            </Label>
            <Input
              id="explorer-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="ak_test_... or ak_live_..."
              className="font-mono text-xs"
            />
          </div>
          {mode === "test" && <Badge variant="info"><FlaskConical className="mr-1 h-3 w-3" />Test key: calls are simulated</Badge>}
          {mode === "live" && <Badge variant="warning"><Wallet className="mr-1 h-3 w-3" />Live key: real calls and messages</Badge>}
          {apiKey && mode === "unknown" && <Badge variant="destructive">Not a CallPlus API key</Badge>}
        </div>
        <p className="text-[11px] text-stone-500">
          Keys are shown once, when you create them on the API keys tab. The key stays in this browser tab only and is sent straight to the API.
          Use a <b>test</b> key to try things safely: <code className="font-mono">POST /calls</code> runs a full simulated call with webhooks, and nothing is charged.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="border border-border p-2 lg:sticky lg:top-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-stone-400" />
            <Input aria-label="Search endpoints" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${all.length} endpoints`} className="h-8 pl-7 text-xs" />
          </div>
          {visible.length === 0 && <p className="p-3 text-xs text-stone-500">No endpoint matches.</p>}
          {visible.map((g) => (
            <div key={g.tag} className="mb-2">
              <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-500">{g.tag}</p>
              {g.operations.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedId(o.id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-stone-100",
                    selected?.id === o.id && "bg-stone-100 font-medium",
                  )}
                >
                  <MethodTag method={o.method} />
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px]" title={o.path}>{o.path.replace("/api/v1", "")}</span>
                  {o.billable && <Wallet aria-label="Costs wallet money" className="h-3 w-3 shrink-0 text-amber-600" />}
                </button>
              ))}
            </div>
          ))}
        </Card>

        {selected && <OperationPanel key={selected.id} spec={specQuery.data} op={selected} apiKey={apiKey.trim()} />}
      </div>
    </div>
  )
}

type SnippetLang = "curl" | "js" | "python"

function OperationPanel({ spec, op, apiKey }: { spec: OpenApiSpec; op: Operation; apiKey: string }) {
  const [pathParams, setPathParams] = useState<Record<string, string>>({})
  const [queryParams, setQueryParams] = useState<Record<string, string>>({})
  const [headerParams, setHeaderParams] = useState<Record<string, string>>({})
  const [body, setBody] = useState(() => exampleBody(spec, op))
  const [lang, setLang] = useState<SnippetLang>("curl")
  const [sending, setSending] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [response, setResponse] = useState<SentResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const url = buildUrl(apiOrigin(API_BASE_URL), op.path, pathParams, queryParams)
  const bodyError = useMemo(() => {
    if (!op.bodySchema || !body.trim()) return null
    try {
      JSON.parse(body)
      return null
    } catch {
      return "Body is not valid JSON"
    }
  }, [body, op.bodySchema])
  const missing = missingPathParams(op.path, pathParams)

  const extraHeaders = Object.fromEntries(Object.entries(headerParams).filter(([, v]) => v.trim()))
  const contentType: Record<string, string> = op.bodySchema ? { "Content-Type": "application/json" } : {}
  const snippetReq = {
    method: op.method,
    url,
    headers: { Authorization: `Bearer ${keyMode(apiKey) === "live" ? "ak_live_..." : "ak_test_..."}`, ...contentType, ...extraHeaders },
    body: op.bodySchema ? body : "",
  }
  const snippet = lang === "curl" ? curlSnippet(snippetReq) : lang === "js" ? jsSnippet(snippetReq) : pythonSnippet(snippetReq)
  const costly = spendsMoney(op, apiKey)
  const canSend = !!apiKey && keyMode(apiKey) !== "unknown" && missing.length === 0 && !bodyError && !sending

  async function send() {
    setConfirmOpen(false)
    setSending(true)
    setError(null)
    try {
      const res = await sendRequest({ ...snippetReq, headers: { ...snippetReq.headers, Authorization: `Bearer ${apiKey}` } })
      setResponse(res)
    } catch (e) {
      setResponse(null)
      setError(
        `The request did not reach the API (${(e as Error).message}). Check your connection, and that this console's address is allowed by the API's CORS settings.`,
      )
    } finally {
      setSending(false)
    }
  }

  const params = op.parameters
  const fieldsFor = (where: "path" | "query" | "header") => params.filter((p) => p.in === where)
  const setters = { path: setPathParams, query: setQueryParams, header: setHeaderParams }
  const values = { path: pathParams, query: queryParams, header: headerParams }

  return (
    <div className="min-w-0 space-y-4">
      <Card className="space-y-3 border border-border p-5">
        <div className="flex flex-wrap items-center gap-2">
          <MethodTag method={op.method} />
          <code className="min-w-0 break-all font-mono text-sm font-medium text-stone-900">{op.path}</code>
        </div>
        <h2 className="text-sm font-semibold text-stone-900">{op.summary}</h2>
        {op.description && <p className="whitespace-pre-line text-xs text-stone-600">{op.description}</p>}
        <div className="flex flex-wrap items-center gap-1.5">
          {op.scopes.map((s) => (
            <Badge key={s} variant="outline" className="font-mono text-[11px]">{s}</Badge>
          ))}
          <span className="text-[11px] text-stone-500">scope{op.scopes.length === 1 ? "" : "s"} the key needs</span>
        </div>
        {op.billable && (
          <div role="note" className={cn("flex items-start gap-2 rounded-md border p-3 text-xs", op.billable.test_mode === "simulated" ? "border-sky-200 bg-sky-50 text-sky-900" : "border-amber-200 bg-amber-50 text-amber-900")}>
            <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              <b>Costs wallet money with a live key.</b> {op.billable.note}.{" "}
              {op.billable.test_mode === "simulated"
                ? "With a test key it is a free dry run: nothing is dialled or charged, and webhooks still fire."
                : "Test keys do not sandbox this endpoint: it really sends and charges whichever key you use."}
            </p>
          </div>
        )}
      </Card>

      <Card className="space-y-4 border border-border p-5">
        {(["path", "query", "header"] as const).map((where) =>
          fieldsFor(where).length === 0 ? null : (
            <div key={where} className="space-y-2">
              <h3 className="text-xs font-semibold capitalize text-stone-900">{where} parameters</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {fieldsFor(where).map((p) => {
                  const schema = resolveSchema(spec, p.schema)
                  const id = `param-${where}-${p.name}`
                  const choices = schema.enum ?? resolveSchema(spec, schema.anyOf?.find((s) => resolveSchema(spec, s).enum)).enum
                  return (
                    <div key={p.name} className="space-y-1">
                      <Label htmlFor={id} className="font-mono text-[11px]">
                        {p.name}
                        {p.required && <span className="text-red-600"> *</span>}
                      </Label>
                      {choices ? (
                        <select
                          id={id}
                          value={values[where][p.name] ?? ""}
                          onChange={(e) => setters[where]((prev) => ({ ...prev, [p.name]: e.target.value }))}
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        >
                          <option value="">(not set)</option>
                          {choices.map((c) => (
                            <option key={String(c)} value={String(c)}>{String(c)}</option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id={id}
                          value={values[where][p.name] ?? ""}
                          onChange={(e) => setters[where]((prev) => ({ ...prev, [p.name]: e.target.value }))}
                          placeholder={schema.default !== undefined ? `default ${String(schema.default)}` : (schema.format ?? (Array.isArray(schema.type) ? schema.type[0] : schema.type) ?? "")}
                          className="h-8 font-mono text-xs"
                        />
                      )}
                      {p.description && <p className="text-[11px] text-stone-500">{p.description}</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          ),
        )}

        {op.bodySchema && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="explorer-body" className="text-xs font-semibold">Request body (JSON){op.bodyRequired && <span className="text-red-600"> *</span>}</Label>
              <Button variant="ghost" size="sm" className="h-6 text-[11px]" onClick={() => setBody(exampleBody(spec, op))}>Reset example</Button>
            </div>
            <Textarea id="explorer-body" value={body} onChange={(e) => setBody(e.target.value)} rows={Math.min(16, Math.max(5, body.split("\n").length + 1))} className="font-mono text-xs" spellCheck={false} aria-invalid={!!bodyError} />
            {bodyError && <p role="alert" className="text-xs text-destructive">{bodyError}</p>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" className="text-xs" disabled={!canSend} onClick={() => (costly ? setConfirmOpen(true) : send())}>
            {sending ? <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="mr-1.5 h-3.5 w-3.5" />}
            Send request
          </Button>
          <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-stone-500" title={url}>{url}</code>
        </div>
        {!apiKey && <p className="text-xs text-stone-500">Paste an API key above to send requests.</p>}
        {missing.length > 0 && <p className="text-xs text-stone-500">Fill in: {missing.join(", ")}</p>}
      </Card>

      {error && (
        <Card className="flex items-start gap-2 border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </Card>
      )}
      {response && <ResponseView response={response} />}

      <Card className="border border-border">
        <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2">
          <div className="flex gap-1" role="tablist" aria-label="Code sample language">
            {([
              ["curl", "curl"],
              ["js", "JavaScript"],
              ["python", "Python"],
            ] as const).map(([id, label]) => (
              <Button key={id} role="tab" aria-selected={lang === id} size="sm" variant={lang === id ? "default" : "ghost"} className="h-7 text-xs" onClick={() => setLang(id)}>
                {label}
              </Button>
            ))}
          </div>
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => copy(snippet, "Code")}>
            <Copy className="mr-1.5 h-3 w-3" /> Copy
          </Button>
        </div>
        <pre className="overflow-x-auto rounded-b-md bg-[#08080a] p-4 text-[11px] leading-relaxed text-zinc-100">{snippet}</pre>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>This request costs wallet money</DialogTitle>
            <DialogDescription className="text-xs">
              {op.billable?.note}. {keyMode(apiKey) === "test" ? "Test keys don't sandbox this endpoint, so it really happens." : "You are using a live key, so it really happens."}{" "}
              Use a test key with <code className="font-mono">POST /calls</code> for a free dry run.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="text-xs" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button className="text-xs" onClick={send}>Send and charge</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ResponseView({ response }: { response: SentResponse }) {
  const pretty = response.json !== undefined ? JSON.stringify(response.json, null, 2) : response.body
  return (
    <Card className="border border-border" aria-label="Response">
      <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 px-4 py-2 text-xs">
        <Badge variant={response.ok ? "success" : response.status >= 500 ? "destructive" : "warning"} className="font-mono">
          {response.status} {response.statusText}
        </Badge>
        <span className="font-mono text-stone-500">{response.ms} ms</span>
        <Button variant="ghost" size="sm" className="ml-auto h-7 text-xs" onClick={() => copy(pretty, "Response")}>
          <Copy className="mr-1.5 h-3 w-3" /> Copy
        </Button>
      </div>
      <details className="border-b border-stone-100 px-4 py-2 text-xs">
        <summary className="cursor-pointer text-stone-600">Headers ({response.headers.length})</summary>
        <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-3 gap-y-0.5 font-mono text-[11px]">
          {response.headers.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-stone-500">{k}</dt>
              <dd className="break-all text-stone-800">{v}</dd>
            </div>
          ))}
        </dl>
      </details>
      <pre className="max-h-[480px] overflow-auto rounded-b-md bg-[#08080a] p-4 text-[11px] leading-relaxed text-zinc-100">{pretty || "(empty body)"}</pre>
    </Card>
  )
}
