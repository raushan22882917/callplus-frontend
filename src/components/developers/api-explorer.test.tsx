import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { OpenApiSpec } from "@/lib/openapi-explorer"
import { apiGetPublicOpenApi } from "@/lib/api/developer-explorer"
import { ApiExplorer } from "./api-explorer"

vi.mock("@/lib/api/client", () => ({ API_BASE_URL: "https://api.example.com/api/v1", getApiErrorMessage: (e: Error) => e.message }))
vi.mock("@/lib/api/developer-explorer", () => ({ apiGetPublicOpenApi: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const spec: OpenApiSpec = {
  openapi: "3.1.0",
  info: { title: "t", version: "1" },
  paths: {
    "/api/v1/calls": {
      get: { tags: ["calls"], summary: "List Calls", "x-scopes": ["calls:read"] },
      post: {
        tags: ["calls"],
        summary: "Create Call",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["to_number"], properties: { to_number: { type: "string", example: "+919800000000" } } } } } },
        "x-scopes": ["calls:write"],
        "x-billable": { kind: "call", note: "From Rs 3.25 a minute, charged to your wallet", test_mode: "simulated" },
      },
    },
    "/api/v1/channels/conversations/{conversation_id}/reply": {
      post: {
        tags: ["channels"],
        summary: "Reply",
        parameters: [{ name: "conversation_id", in: "path", required: true, schema: { type: "string" } }],
        "x-scopes": ["messages:write"],
        "x-billable": { kind: "message", note: "Rs 1.50 a WhatsApp message", test_mode: "real" },
      },
    },
  },
}

const wrap = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ApiExplorer />
    </QueryClientProvider>,
  )

describe("ApiExplorer", () => {
  beforeEach(() => {
    vi.mocked(apiGetPublicOpenApi).mockResolvedValue(spec)
  })

  it("opens on POST /calls with its scope, cost note and example body", async () => {
    wrap()
    expect(await screen.findByRole("heading", { name: "Create Call" })).toBeInTheDocument()
    expect(screen.getByText("calls:write")).toBeInTheDocument()
    expect(screen.getByRole("note")).toHaveTextContent(/free dry run/)
    expect(screen.getByLabelText(/Request body/)).toHaveValue('{\n  "to_number": "+919800000000"\n}')
    expect(screen.getByRole("button", { name: /Send request/ })).toBeDisabled()
  })

  it("sends with a test key without asking, and shows the response", async () => {
    const fetchMock = vi.fn(async () => new Response('{"id":"call_1","test_mode":true}', { status: 201, statusText: "Created" }))
    vi.stubGlobal("fetch", fetchMock)
    const user = userEvent.setup()
    wrap()
    await screen.findByRole("heading", { name: "Create Call" })
    await user.type(screen.getByLabelText(/API key to send/), "ak_test_secret")
    expect(screen.getByText(/Test key: calls are simulated/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Send request/ }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe("https://api.example.com/api/v1/calls")
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer ak_test_secret")
    expect(await screen.findByText(/201 Created/)).toBeInTheDocument()
    expect(screen.getByText(/"call_1"/)).toBeInTheDocument()
    // the real key never ends up in the copyable snippet
    expect(screen.queryByText(/ak_test_secret/)).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("asks before a request that spends wallet money", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    const user = userEvent.setup()
    wrap()
    await screen.findByRole("heading", { name: "Create Call" })
    await user.click(screen.getByRole("button", { name: /\/channels\/conversations/ }))
    expect(screen.getByRole("note")).toHaveTextContent(/Test keys do not sandbox this endpoint/)
    await user.type(screen.getByLabelText(/API key to send/), "ak_test_secret")
    await user.type(screen.getByLabelText(/^conversation_id/), "c1")
    await user.click(screen.getByRole("button", { name: /Send request/ }))

    expect(await screen.findByText("This request costs wallet money")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    await user.click(screen.getByRole("button", { name: "Send and charge" }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://api.example.com/api/v1/channels/conversations/c1/reply")
    vi.unstubAllGlobals()
  })

  it("filters endpoints by search", async () => {
    const user = userEvent.setup()
    wrap()
    await screen.findByRole("heading", { name: "Create Call" })
    await user.type(screen.getByLabelText("Search endpoints"), "reply")
    expect(screen.queryByText("calls", { selector: "p" })).not.toBeInTheDocument()
    expect(screen.getByText("channels", { selector: "p" })).toBeInTheDocument()
  })

  it("explains when the reference can't load", async () => {
    vi.mocked(apiGetPublicOpenApi).mockRejectedValue(new Error("Forbidden"))
    wrap()
    expect(await screen.findByText(/Could not load the API reference: Forbidden/)).toBeInTheDocument()
  })
})
