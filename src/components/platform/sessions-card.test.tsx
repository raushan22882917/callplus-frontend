import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as api from "@/lib/api/security"
import type { UserSession } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { SessionsCard } from "./sessions-card"

vi.mock("@/lib/api/security")
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const session = (over: Partial<UserSession>): UserSession => ({
  id: "s1",
  device: "Chrome on macOS",
  ip_address: "203.0.113.5",
  created_at: "2026-10-18T10:00:00Z",
  last_seen_at: "2026-10-20T09:00:00Z",
  current: true,
  ...over,
})

describe("SessionsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
    vi.spyOn(window, "confirm").mockReturnValue(true)
    vi.mocked(api.apiRevokeSession).mockResolvedValue(undefined)
    vi.mocked(api.apiRevokeOtherSessions).mockResolvedValue({ revoked: 2 })
  })

  it("lists devices, marks this one, and only offers sign-out for the others", async () => {
    vi.mocked(api.apiListSessions).mockResolvedValue([
      session({}),
      session({ id: "s2", device: "Safari on iPhone", ip_address: "198.51.100.9", current: false }),
    ])
    renderWithQuery(<SessionsCard />)

    expect(await screen.findByText("Chrome on macOS")).toBeInTheDocument()
    expect(screen.getByText("This device")).toBeInTheDocument()
    expect(screen.getByText("Safari on iPhone")).toBeInTheDocument()
    expect(screen.getByText(/198\.51\.100\.9/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Sign out Safari on iPhone" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Sign out Chrome on macOS" })).not.toBeInTheDocument() // never for this device
  })

  it("signs one device out by its id", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiListSessions).mockResolvedValue([session({}), session({ id: "s2", device: "Firefox on Windows", current: false })])
    renderWithQuery(<SessionsCard />)
    await user.click(await screen.findByRole("button", { name: "Sign out Firefox on Windows" }))
    await waitFor(() => expect(api.apiRevokeSession).toHaveBeenCalledWith("s2", expect.anything()))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Signed that device out"))
  })

  it("signs out everywhere else after asking, and says how many", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiListSessions).mockResolvedValue([session({}), session({ id: "s2", current: false }), session({ id: "s3", current: false })])
    renderWithQuery(<SessionsCard />)
    await user.click(await screen.findByRole("button", { name: "Sign out everywhere else" }))
    expect(window.confirm).toHaveBeenCalled()
    await waitFor(() => expect(api.apiRevokeOtherSessions).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Signed out 2 other devices"))
  })

  it("does nothing if the confirmation is declined", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false)
    const user = userEvent.setup()
    vi.mocked(api.apiListSessions).mockResolvedValue([session({}), session({ id: "s2", current: false })])
    renderWithQuery(<SessionsCard />)
    await user.click(await screen.findByRole("button", { name: "Sign out everywhere else" }))
    expect(api.apiRevokeOtherSessions).not.toHaveBeenCalled()
  })

  it("hides the sign-out-everywhere button when this is the only device", async () => {
    vi.mocked(api.apiListSessions).mockResolvedValue([session({})])
    renderWithQuery(<SessionsCard />)
    await screen.findByText("This device")
    expect(screen.queryByRole("button", { name: "Sign out everywhere else" })).not.toBeInTheDocument()
  })

  it("explains an empty list and a failed load", async () => {
    vi.mocked(api.apiListSessions).mockResolvedValue([])
    const { unmount } = renderWithQuery(<SessionsCard />)
    expect(await screen.findByText(/No other sessions are being tracked yet/)).toBeInTheDocument()
    unmount()

    vi.mocked(api.apiListSessions).mockRejectedValue(new Error("boom"))
    renderWithQuery(<SessionsCard />)
    expect(await screen.findByRole("alert")).toBeInTheDocument()
  })

  it("reports a failed sign-out", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiRevokeSession).mockRejectedValue(new Error("no"))
    vi.mocked(api.apiListSessions).mockResolvedValue([session({}), session({ id: "s2", current: false })])
    renderWithQuery(<SessionsCard />)
    await user.click(await screen.findByRole("button", { name: "Sign out Chrome on macOS" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
  })
})
