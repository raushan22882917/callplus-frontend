import { render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAuthStore } from "@/lib/stores/auth-store"
import * as endpoints from "@/lib/api/endpoints"
import DevelopersPage from "./page"

vi.mock("@/lib/api/endpoints", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/endpoints")>()),
  apiListApiKeys: vi.fn(async () => []),
}))
vi.mock("@/lib/api/developer-explorer", () => ({ apiGetPublicOpenApi: vi.fn(), apiListMcpTools: vi.fn(async () => []) }))

const wrap = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DevelopersPage />
    </QueryClientProvider>,
  )

function signInAs(role: string, permissionCodes: string[]) {
  useAuthStore.setState({
    currentTenant: { id: "t1", name: "Shop", slug: "shop" },
    currentUser: { role_name: role },
    permissionCodes,
  } as never)
}

describe("Developers page access", () => {
  beforeEach(() => vi.clearAllMocks())

  it("locks the page for roles without admin permissions, and loads nothing", () => {
    signInAs("AGENT", ["calls.read", "customers.read"])
    wrap()
    expect(screen.getByText("Only workspace admins can use developer tools")).toBeInTheDocument()
    expect(screen.queryByRole("navigation", { name: "Developer sections" })).not.toBeInTheDocument()
    expect(endpoints.apiListApiKeys).not.toHaveBeenCalled()
  })

  it.each([
    ["OWNER", []],
    ["CUSTOM", ["integrations.manage"]],
    ["CUSTOM", ["settings.manage"]],
  ])("opens for %s with %j", async (role, codes) => {
    signInAs(role, codes)
    wrap()
    expect(screen.getByRole("navigation", { name: "Developer sections" })).toBeInTheDocument()
    for (const tab of ["API keys", "API explorer", "Connect an AI agent"]) expect(screen.getByText(tab)).toBeInTheDocument()
    expect(screen.queryByText("Only workspace admins can use developer tools")).not.toBeInTheDocument()
  })
})
