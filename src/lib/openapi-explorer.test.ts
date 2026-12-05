import { describe, expect, it, vi } from "vitest"
import {
  type OpenApiSpec,
  apiOrigin,
  buildUrl,
  curlSnippet,
  exampleBody,
  filterGroups,
  groupOperations,
  jsSnippet,
  keyMode,
  missingPathParams,
  pyLiteral,
  pythonSnippet,
  sendRequest,
  spendsMoney,
} from "./openapi-explorer"

// Shaped like GET /developer/openapi (apps/api/app/api/v1/developer_explorer.py).
const spec: OpenApiSpec = {
  openapi: "3.1.0",
  info: { title: "CallPlus public API", version: "1" },
  paths: {
    "/api/v1/calls": {
      get: {
        tags: ["calls"],
        summary: "List Calls",
        parameters: [
          { name: "direction", in: "query", schema: { anyOf: [{ enum: ["inbound", "outbound"], type: "string" }, { type: "null" }] } },
          { name: "limit", in: "query", schema: { type: "integer", default: 50 } },
        ],
        "x-scopes": ["calls:read"],
      },
      post: {
        tags: ["calls"],
        operationId: "create_call_api_v1_calls_post",
        parameters: [{ name: "Idempotency-Key", in: "header", schema: { type: "string" } }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/CallCreate" } } } },
        "x-scopes": ["calls:write"],
        "x-billable": { kind: "call", note: "From Rs 3.25 a minute, charged to your wallet", test_mode: "simulated" },
      },
    },
    "/api/v1/calls/{call_id}": {
      get: { tags: ["calls"], summary: "Get Call", parameters: [{ name: "call_id", in: "path", required: true, schema: { type: "string", format: "uuid" } }], "x-scopes": ["calls:read"] },
    },
    "/api/v1/channels/conversations/{conversation_id}/reply": {
      post: {
        tags: ["channels"],
        summary: "Reply",
        "x-scopes": ["messages:write"],
        "x-billable": { kind: "message", note: "Rs 1.50 a WhatsApp message", test_mode: "real" },
      },
    },
  },
  components: {
    schemas: {
      CallCreate: {
        type: "object",
        required: ["direction", "to_number", "ai_agent_id"],
        properties: {
          direction: { $ref: "#/components/schemas/CallDirection" },
          to_number: { type: "string", title: "To Number" },
          ai_agent_id: { type: "string", format: "uuid" },
          notes: { type: "string" },
          record: { type: "boolean", default: true },
        },
      },
      CallDirection: { type: "string", enum: ["outbound", "inbound"] },
    },
  },
}

describe("groupOperations", () => {
  const groups = groupOperations(spec)
  const calls = groups.find((g) => g.tag === "calls")!

  it("groups by tag, sorted, with every operation", () => {
    expect(groups.map((g) => g.tag)).toEqual(["calls", "channels"])
    expect(calls.operations.map((o) => o.id)).toEqual(["get /api/v1/calls", "post /api/v1/calls", "get /api/v1/calls/{call_id}"])
  })

  it("carries scopes, billing and a readable name", () => {
    const create = calls.operations[1]
    expect(create.summary).toBe("Create call")
    expect(create.scopes).toEqual(["calls:write"])
    expect(create.billable?.test_mode).toBe("simulated")
    expect(create.bodyRequired).toBe(true)
    expect(calls.operations[0].billable).toBeNull()
  })

  it("filters by path, summary or method", () => {
    expect(filterGroups(groups, "reply").map((g) => g.tag)).toEqual(["channels"])
    expect(filterGroups(groups, "POST").flatMap((g) => g.operations).length).toBe(2)
    expect(filterGroups(groups, "  ")).toBe(groups)
    expect(filterGroups(groups, "nothing-like-this")).toEqual([])
  })
})

describe("exampleBody", () => {
  it("fills required fields and defaults, following $refs", () => {
    const create = groupOperations(spec)[0].operations[1]
    expect(JSON.parse(exampleBody(spec, create))).toEqual({
      direction: "outbound",
      to_number: "+919876543210",
      ai_agent_id: "00000000-0000-0000-0000-000000000000",
      record: true,
    })
  })

  it("is empty when there is no body", () => {
    expect(exampleBody(spec, groupOperations(spec)[0].operations[0])).toBe("")
  })
})

describe("URLs", () => {
  it("fills path params, encodes them, and drops empty query params", () => {
    expect(buildUrl("https://api.example.com/", "/api/v1/calls/{call_id}", { call_id: "a b" }, { limit: "5", direction: "" })).toBe(
      "https://api.example.com/api/v1/calls/a%20b?limit=5",
    )
    expect(buildUrl("https://api.example.com", "/api/v1/calls/{call_id}", {}, {})).toBe("https://api.example.com/api/v1/calls/%7Bcall_id%7D")
  })

  it("lists unfilled path params", () => {
    expect(missingPathParams("/a/{x}/b/{y}", { x: "1", y: " " })).toEqual(["y"])
  })

  it("takes the API origin off the base URL", () => {
    expect(apiOrigin("https://api.example.com/api/v1")).toBe("https://api.example.com")
    expect(apiOrigin("http://localhost:8000/api/v1")).toBe("http://localhost:8000")
  })
})

describe("snippets", () => {
  const req = {
    method: "post" as const,
    url: "https://api.example.com/api/v1/calls",
    headers: { Authorization: "Bearer ak_test_...", "Content-Type": "application/json" },
    body: '{\n  "to_number": "+91 98",\n  "note": "it\'s fine",\n  "record": true,\n  "agent": null\n}',
  }

  it("curl quotes safely and compacts the body", () => {
    const curl = curlSnippet(req)
    expect(curl).toContain("curl -X POST 'https://api.example.com/api/v1/calls'")
    expect(curl).toContain("-H 'Authorization: Bearer ak_test_...'")
    expect(curl).toContain(`-d '{"to_number":"+91 98","note":"it'\\''s fine","record":true,"agent":null}'`)
  })

  it("JavaScript uses fetch with the same request", () => {
    const js = jsSnippet(req)
    expect(js).toContain('fetch("https://api.example.com/api/v1/calls"')
    expect(js).toContain('method: "POST"')
    expect(js).toContain('"Authorization": "Bearer ak_test_..."')
    expect(js).toContain("body: JSON.stringify(")
  })

  it("Python uses requests with Python literals", () => {
    const py = pythonSnippet(req)
    expect(py).toContain("requests.post(")
    expect(py).toContain('"record": True')
    expect(py).toContain('"agent": None')
    expect(py).toContain("json=")
    expect(pythonSnippet({ ...req, method: "get", body: "" })).not.toContain("json=")
  })

  it("leaves true/false/null inside strings alone", () => {
    expect(pyLiteral({ s: "true null", b: false })).toContain('"s": "true null"')
  })
})

describe("keys and money", () => {
  const [calls, channels] = groupOperations(spec)
  const createCall = calls.operations[1]
  const reply = channels.operations[0]
  const listCalls = calls.operations[0]

  it("recognises key modes", () => {
    expect(keyMode("ak_test_abc")).toBe("test")
    expect(keyMode("ak_live_abc")).toBe("live")
    expect(keyMode("ccb_mcp_abc")).toBe("unknown")
  })

  it("asks before spending: live keys, or test keys on routes they don't sandbox", () => {
    expect(spendsMoney(createCall, "ak_test_x")).toBe(false)
    expect(spendsMoney(createCall, "ak_live_x")).toBe(true)
    expect(spendsMoney(reply, "ak_test_x")).toBe(true)
    expect(spendsMoney(listCalls, "ak_live_x")).toBe(false)
  })
})

describe("sendRequest", () => {
  it("returns status, timing, headers and parsed JSON", async () => {
    const fetchImpl = vi.fn(async () => new Response('{"id":"c1"}', { status: 201, statusText: "Created", headers: { "content-type": "application/json" } }))
    const res = await sendRequest(
      { method: "post", url: "https://api.example.com/api/v1/calls", headers: { Authorization: "Bearer ak_test_1" }, body: '{"a":1}' },
      fetchImpl as unknown as typeof fetch,
    )
    expect(fetchImpl).toHaveBeenCalledWith("https://api.example.com/api/v1/calls", {
      method: "POST",
      headers: { Authorization: "Bearer ak_test_1" },
      body: '{"a":1}',
    })
    expect(res).toMatchObject({ status: 201, ok: true, json: { id: "c1" } })
    expect(res.headers).toContainEqual(["content-type", "application/json"])
    expect(res.ms).toBeGreaterThanOrEqual(0)
  })

  it("never sends a body on GET and copes with non-JSON replies", async () => {
    const fetchImpl = vi.fn(async () => new Response("oops", { status: 502 }))
    const res = await sendRequest({ method: "get", url: "u", headers: {}, body: "{}" }, fetchImpl as unknown as typeof fetch)
    expect((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body).toBeUndefined()
    expect(res).toMatchObject({ status: 502, ok: false, json: undefined, body: "oops" })
  })
})
