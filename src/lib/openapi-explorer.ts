/**
 * Turns the backend's public OpenAPI schema (GET /developer/openapi) into what
 * the API explorer needs: operations grouped by tag, form fields, an example
 * body, the request URL, and copyable curl / JavaScript / Python snippets.
 * Pure functions, no React, so they are easy to test.
 */

export type JsonSchema = {
  $ref?: string
  type?: string | string[]
  format?: string
  title?: string
  description?: string
  enum?: unknown[]
  default?: unknown
  example?: unknown
  examples?: unknown[]
  properties?: Record<string, JsonSchema>
  required?: string[]
  items?: JsonSchema
  anyOf?: JsonSchema[]
  oneOf?: JsonSchema[]
  allOf?: JsonSchema[]
  const?: unknown
}

export interface OpenApiParameter {
  name: string
  in: "path" | "query" | "header" | "cookie"
  required?: boolean
  description?: string
  schema?: JsonSchema
}

export interface Billable {
  kind: "call" | "whatsapp" | "email" | "message" | "campaign"
  note: string
  /** "simulated": a test key (ak_test_) runs it without dialling or charging. */
  test_mode: "simulated" | "real"
}

export interface OpenApiOperation {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  parameters?: OpenApiParameter[]
  requestBody?: { required?: boolean; content?: Record<string, { schema?: JsonSchema }> }
  "x-scopes"?: string[]
  "x-billable"?: Billable
}

export interface OpenApiSpec {
  openapi: string
  info: { title: string; version: string; description?: string }
  paths: Record<string, Record<string, OpenApiOperation>>
  components?: { schemas?: Record<string, JsonSchema> }
}

export const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const
export type HttpMethod = (typeof HTTP_METHODS)[number]

export interface Operation {
  id: string
  method: HttpMethod
  path: string
  tag: string
  summary: string
  description: string
  parameters: OpenApiParameter[]
  bodySchema: JsonSchema | null
  bodyRequired: boolean
  scopes: string[]
  billable: Billable | null
}

export interface OperationGroup {
  tag: string
  operations: Operation[]
}

function humanize(operationId: string | undefined, method: string, path: string): string {
  if (!operationId) return `${method.toUpperCase()} ${path}`
  // FastAPI ids look like "list_calls_api_v1_calls_get": keep the function name.
  const name = operationId.split("_api_v1_")[0] || operationId
  const words = name.replace(/_/g, " ").trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** Every operation in the spec, grouped by its first tag, in spec order. */
export function groupOperations(spec: OpenApiSpec): OperationGroup[] {
  const groups = new Map<string, Operation[]>()
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    for (const method of HTTP_METHODS) {
      const op = item[method]
      if (!op) continue
      const tag = op.tags?.[0] ?? "other"
      const json = op.requestBody?.content?.["application/json"]
      const operation: Operation = {
        id: `${method} ${path}`,
        method,
        path,
        tag,
        summary: op.summary || humanize(op.operationId, method, path),
        description: op.description ?? "",
        parameters: (op.parameters ?? []).filter((p) => p.in !== "cookie"),
        bodySchema: json?.schema ?? null,
        bodyRequired: !!op.requestBody?.required,
        scopes: op["x-scopes"] ?? [],
        billable: op["x-billable"] ?? null,
      }
      if (!groups.has(tag)) groups.set(tag, [])
      groups.get(tag)!.push(operation)
    }
  }
  return [...groups.entries()]
    .map(([tag, operations]) => ({ tag, operations }))
    .sort((a, b) => a.tag.localeCompare(b.tag))
}

/** Case-insensitive match on path, summary, tag or method. */
export function filterGroups(groups: OperationGroup[], query: string): OperationGroup[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups
    .map((g) => ({
      tag: g.tag,
      operations: g.operations.filter((o) =>
        [o.path, o.summary, o.tag, o.method].some((s) => s.toLowerCase().includes(q)),
      ),
    }))
    .filter((g) => g.operations.length > 0)
}

export function resolveSchema(spec: OpenApiSpec, schema: JsonSchema | undefined | null): JsonSchema {
  let current = schema ?? {}
  for (let depth = 0; current.$ref && depth < 20; depth++) {
    const name = current.$ref.split("/").pop() ?? ""
    current = spec.components?.schemas?.[name] ?? {}
  }
  return current
}

function primaryType(schema: JsonSchema): string | undefined {
  if (Array.isArray(schema.type)) return schema.type.find((t) => t !== "null")
  return schema.type
}

/** A plausible example value for a schema, preferring its own example/default. */
export function exampleFor(spec: OpenApiSpec, raw: JsonSchema | undefined, depth = 0): unknown {
  const schema = resolveSchema(spec, raw)
  if (depth > 6) return null
  if (schema.example !== undefined) return schema.example
  if (schema.examples?.length) return schema.examples[0]
  if (schema.default !== undefined) return schema.default
  if (schema.const !== undefined) return schema.const
  if (schema.enum?.length) return schema.enum[0]
  const union = schema.anyOf ?? schema.oneOf
  if (union?.length) {
    const nonNull = union.find((s) => resolveSchema(spec, s).type !== "null") ?? union[0]
    return exampleFor(spec, nonNull, depth + 1)
  }
  if (schema.allOf?.length) return exampleFor(spec, schema.allOf[0], depth + 1)
  switch (primaryType(schema)) {
    case "object": {
      const out: Record<string, unknown> = {}
      const required = new Set(schema.required ?? [])
      for (const [key, prop] of Object.entries(schema.properties ?? {})) {
        // Keep the example short: required fields, plus optional ones with a default.
        const resolved = resolveSchema(spec, prop)
        if (required.has(key) || resolved.default !== undefined) out[key] = exampleFor(spec, prop, depth + 1)
      }
      return out
    }
    case "array":
      return schema.items ? [exampleFor(spec, schema.items, depth + 1)] : []
    case "integer":
    case "number":
      return 0
    case "boolean":
      return false
    case "string":
      if (schema.format === "uuid") return "00000000-0000-0000-0000-000000000000"
      if (schema.format === "date-time") return new Date(0).toISOString()
      if (schema.format === "date") return "2026-01-01"
      if (schema.format === "email") return "name@example.com"
      if (/phone|number/i.test(schema.title ?? "")) return "+919876543210"
      return ""
    default:
      return null
  }
}

export function exampleBody(spec: OpenApiSpec, op: Operation): string {
  if (!op.bodySchema) return ""
  return JSON.stringify(exampleFor(spec, op.bodySchema), null, 2)
}

/** Fills {path} params and appends non-empty query params. */
export function buildUrl(
  baseUrl: string,
  path: string,
  pathParams: Record<string, string>,
  query: Record<string, string>,
): string {
  const filled = path.replace(/\{([^}]+)\}/g, (_, name: string) =>
    encodeURIComponent(pathParams[name] || `{${name}}`),
  )
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== "") params.append(k, v)
  const qs = params.toString()
  return `${baseUrl.replace(/\/+$/, "")}${filled}${qs ? `?${qs}` : ""}`
}

/** The API's origin: request paths in the spec already start with /api/v1. */
export function apiOrigin(apiBaseUrl: string): string {
  try {
    return new URL(apiBaseUrl).origin
  } catch {
    return apiBaseUrl.replace(/\/api\/v1\/?$/, "")
  }
}

export function missingPathParams(path: string, pathParams: Record<string, string>): string[] {
  return [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).filter((name) => !pathParams[name]?.trim())
}

export interface SnippetRequest {
  method: HttpMethod
  url: string
  headers: Record<string, string>
  body: string
}

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`

export function curlSnippet(req: SnippetRequest): string {
  const lines = [`curl -X ${req.method.toUpperCase()} ${shellQuote(req.url)}`]
  for (const [k, v] of Object.entries(req.headers)) lines.push(`  -H ${shellQuote(`${k}: ${v}`)}`)
  if (req.body.trim()) lines.push(`  -d ${shellQuote(compactJson(req.body))}`)
  return lines.join(" \\\n")
}

export function jsSnippet(req: SnippetRequest): string {
  const opts: string[] = [`  method: "${req.method.toUpperCase()}",`]
  opts.push(`  headers: ${JSON.stringify(req.headers, null, 2).replace(/\n/g, "\n  ")},`)
  if (req.body.trim()) opts.push(`  body: JSON.stringify(${indent(prettyJson(req.body), 2)}),`)
  return [
    `const res = await fetch(${JSON.stringify(req.url)}, {`,
    ...opts,
    `})`,
    `console.log(res.status, await res.json())`,
  ].join("\n")
}

export function pythonSnippet(req: SnippetRequest): string {
  const args = [`    ${JSON.stringify(req.url)},`, `    headers=${pyLiteral(req.headers, 4)},`]
  if (req.body.trim()) {
    let parsed: unknown
    try {
      parsed = JSON.parse(req.body)
      args.push(`    json=${pyLiteral(parsed, 4)},`)
    } catch {
      args.push(`    data=${JSON.stringify(req.body)},`)
    }
  }
  return [
    "import requests",
    "",
    `res = requests.${req.method}(`,
    ...args,
    "    timeout=30,",
    ")",
    "print(res.status_code, res.json())",
  ].join("\n")
}

function compactJson(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body))
  } catch {
    return body
  }
}

function prettyJson(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return JSON.stringify(body)
  }
}

function indent(text: string, spaces: number): string {
  return text.replace(/\n/g, `\n${" ".repeat(spaces)}`)
}

/** JSON → Python literal (True/False/None), indented to sit inside a call. */
export function pyLiteral(value: unknown, baseIndent = 0): string {
  const json = JSON.stringify(value, null, 4) ?? "None"
  const py = json.replace(/("(?:[^"\\]|\\.)*")|\b(true|false|null)\b/g, (m, str: string | undefined, kw: string | undefined) => {
    if (str) return str
    return kw === "true" ? "True" : kw === "false" ? "False" : "None"
  })
  return indent(py, baseIndent)
}

export interface SentResponse {
  status: number
  statusText: string
  ok: boolean
  ms: number
  headers: [string, string][]
  body: string
  /** Pretty-printed when the body is JSON. */
  json: unknown | undefined
}

/** Sends one request straight from the browser with the given API key. */
export async function sendRequest(req: SnippetRequest, fetchImpl: typeof fetch = fetch): Promise<SentResponse> {
  const started = performance.now()
  const res = await fetchImpl(req.url, {
    method: req.method.toUpperCase(),
    headers: req.headers,
    body: req.body.trim() && req.method !== "get" ? req.body : undefined,
  })
  const text = await res.text()
  const ms = Math.round(performance.now() - started)
  let json: unknown
  try {
    json = text ? JSON.parse(text) : undefined
  } catch {
    json = undefined
  }
  const headers: [string, string][] = []
  res.headers.forEach((value, key) => headers.push([key, value]))
  return { status: res.status, statusText: res.statusText, ok: res.ok, ms, headers, body: text, json }
}

export type KeyMode = "test" | "live" | "unknown"

export function keyMode(key: string): KeyMode {
  if (key.startsWith("ak_test_")) return "test"
  if (key.startsWith("ak_live_")) return "live"
  return "unknown"
}

/**
 * Whether sending this request costs wallet money, and so needs a confirm:
 * a billable route with a live key, or one a test key doesn't sandbox.
 */
export function spendsMoney(op: Operation, key: string): boolean {
  if (!op.billable) return false
  return !(keyMode(key) === "test" && op.billable.test_mode === "simulated")
}
