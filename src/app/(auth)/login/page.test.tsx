import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as oauth from "@/lib/api/oauth"
import { renderWithQuery } from "@/test/utils"
import LoginPage from "./page"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock("@/lib/api/oauth", async (orig) => {
  const real = await orig<typeof import("@/lib/api/oauth")>()
  return { ...real, apiOAuthLoginProviders: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

let navigatedTo = ""
beforeEach(() => {
  vi.clearAllMocks()
  navigatedTo = ""
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { search: "", get href() { return navigatedTo }, set href(value: string) { navigatedTo = value } },
  })
})

describe("LoginPage with Google", () => {
  it("offers Continue with Google, passing the workspace address so an email in several workspaces picks the right one", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue(["google"])
    const user = userEvent.setup()
    renderWithQuery(<LoginPage />)
    await user.type(screen.getByPlaceholderText("e.g. acme"), "lotus-salon")
    await user.click(await screen.findByRole("button", { name: "Continue with Google" }))
    expect(navigatedTo).toMatch(/\/auth\/oauth\/google\/login\?tenant_slug=lotus-salon$/)
  })

  it("says Google sign-in needs an account and points new people to sign-up", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue(["google"])
    renderWithQuery(<LoginPage />)
    expect(await screen.findByRole("button", { name: "Continue with Google" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Create a workspace with Google" })).toHaveAttribute("href", "/signup")
  })

  it("shows no Google button when the platform has not switched it on, but password sign-in remains", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue([])
    renderWithQuery(<LoginPage />)
    await waitFor(() => expect(oauth.apiOAuthLoginProviders).toHaveBeenCalled())
    expect(screen.queryByRole("button", { name: /Continue with (Google|Microsoft)/ })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Sign In/ })).toBeInTheDocument()
  })

  it("has no single sign-on button and no Microsoft button", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue(["google"])
    renderWithQuery(<LoginPage />)
    await screen.findByRole("button", { name: "Continue with Google" })
    expect(screen.queryByRole("button", { name: /SSO|single sign/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Microsoft/ })).not.toBeInTheDocument()
  })
})
