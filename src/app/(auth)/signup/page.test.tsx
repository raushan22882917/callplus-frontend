import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as oauth from "@/lib/api/oauth"
import { renderWithQuery } from "@/test/utils"
import SignupPage from "./page"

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
    value: { get href() { return navigatedTo }, set href(value: string) { navigatedTo = value } },
  })
})

describe("SignupPage with Google", () => {
  it("offers Continue with Google above the email form, and sends the company name so the workspace is named for it", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue(["google"])
    const user = userEvent.setup()
    renderWithQuery(<SignupPage />)
    await user.type(screen.getByLabelText("Company name"), "Lotus Salon")
    await user.click(await screen.findByRole("button", { name: "Continue with Google" }))
    expect(navigatedTo).toMatch(/\/auth\/oauth\/google\/login\?mode=signup&company_name=Lotus\+Salon$/)
    expect(screen.getByText("or sign up with email")).toBeInTheDocument()
  })

  it("signs up with Google even before a company name is typed", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue(["google"])
    const user = userEvent.setup()
    renderWithQuery(<SignupPage />)
    await user.click(await screen.findByRole("button", { name: "Continue with Google" }))
    expect(navigatedTo).toMatch(/\/auth\/oauth\/google\/login\?mode=signup$/)
  })

  it("shows no social buttons, and no stray divider, when the platform has not switched any on", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockResolvedValue([])
    renderWithQuery(<SignupPage />)
    await waitFor(() => expect(oauth.apiOAuthLoginProviders).toHaveBeenCalled())
    expect(screen.queryByRole("button", { name: /Continue with/ })).not.toBeInTheDocument()
    expect(screen.queryByText("or sign up with email")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Create workspace/ })).toBeInTheDocument()
  })

  it("still works when the list of providers cannot be loaded", async () => {
    vi.mocked(oauth.apiOAuthLoginProviders).mockRejectedValue(new Error("down"))
    renderWithQuery(<SignupPage />)
    await waitFor(() => expect(oauth.apiOAuthLoginProviders).toHaveBeenCalled())
    expect(screen.queryByRole("button", { name: /Continue with/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText("Work email")).toBeInTheDocument()
  })
})
