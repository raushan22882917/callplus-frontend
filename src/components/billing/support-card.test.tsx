import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { SUPPORT_EMAIL } from "@/lib/support"
import { renderWithQuery, signIn } from "@/test/utils"
import { SupportCard } from "./support-card"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["billing.manage"])
})

describe("SupportCard", () => {
  it("opens the AI assistant with a billing question", async () => {
    const openDrawer = vi.fn()
    useAssistantDrawerStore.setState({ openDrawer } as never)
    const user = userEvent.setup()
    renderWithQuery(<SupportCard />)
    await user.click(screen.getByRole("button", { name: /Ask the AI assistant/ }))
    expect(openDrawer).toHaveBeenCalledWith(expect.stringMatching(/billing/i))
  })

  it("writes to the support address, with the workspace in the subject", () => {
    renderWithQuery(<SupportCard />)
    expect(screen.getByText(SUPPORT_EMAIL)).toBeInTheDocument()
    const link = screen.getByRole("link", { name: "Write an email" })
    const href = link.getAttribute("href") ?? ""
    expect(href.startsWith(`mailto:${SUPPORT_EMAIL}?`)).toBe(true)
    expect(decodeURIComponent(href)).toContain("subject=Billing help - Demo Salon")
  })

  it("copies the address", async () => {
    const user = userEvent.setup()
    renderWithQuery(<SupportCard />)
    await user.click(screen.getByRole("button", { name: "Copy the support email address" }))
    expect(await navigator.clipboard.readText()).toBe(SUPPORT_EMAIL)
  })

  it("answers the common questions", async () => {
    const user = userEvent.setup()
    renderWithQuery(<SupportCard />)
    await user.click(screen.getByText("Does it renew by itself?"))
    expect(screen.getByText(/pay for it again to keep going/)).toBeVisible()
    expect(screen.getByText("Where is my GST invoice?")).toBeInTheDocument()
  })
})
