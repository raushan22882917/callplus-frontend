import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { oauthSignupUrl } from "@/lib/api/oauth"
import { OAuthButtons } from "./oauth-buttons"

describe("OAuthButtons", () => {
  it("shows Continue with Google when the platform has switched it on, and reports the pick", async () => {
    const onPick = vi.fn()
    const user = userEvent.setup()
    render(<OAuthButtons providers={["google"]} onPick={onPick} />)
    expect(screen.getByRole("group", { name: "Continue with" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Continue with Google" }))
    expect(onPick).toHaveBeenCalledWith("google")
    expect(screen.queryByRole("button", { name: /Microsoft/ })).not.toBeInTheDocument()
  })

  it("renders nothing when no provider is configured, so there is never a dead button", () => {
    const { container } = render(<OAuthButtons providers={[]} onPick={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it("can be switched off while something else is happening", () => {
    render(<OAuthButtons providers={["google"]} onPick={() => {}} disabled />)
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDisabled()
  })
})

describe("oauthSignupUrl", () => {
  it("asks for sign-up mode and carries the company name when there is a real one", () => {
    expect(oauthSignupUrl("google", " Lotus Salon ")).toMatch(/\/auth\/oauth\/google\/login\?mode=signup&company_name=Lotus\+Salon$/)
    expect(oauthSignupUrl("google")).toMatch(/\/auth\/oauth\/google\/login\?mode=signup$/)
    expect(oauthSignupUrl("google", "x")).not.toContain("company_name") // too short to be a name
    expect(oauthSignupUrl("google", "y".repeat(300))).toContain(`company_name=${"y".repeat(120)}`)
  })
})
