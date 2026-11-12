import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/workspace"
import { renderWithQuery, signIn } from "@/test/utils"
import { TransferTargetsCard } from "./transfer-targets-card"

vi.mock("@/lib/api/workspace", async (orig) => {
  const real = await orig<typeof import("@/lib/api/workspace")>()
  return {
    ...real,
    apiListTransferTargets: vi.fn(), apiCreateTransferTarget: vi.fn(), apiUpdateTransferTarget: vi.fn(), apiDeleteTransferTarget: vi.fn(),
  }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const target = { id: "t1", name: "Front desk", phone_number: "+919876543210", is_active: true, priority: 100, created_at: "2026-01-01T00:00:00Z" }

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["agents.read", "agents.manage"])
  vi.mocked(api.apiListTransferTargets).mockResolvedValue([target])
})

describe("TransferTargetsCard", () => {
  it("lists numbers, lowest priority first", async () => {
    vi.mocked(api.apiListTransferTargets).mockResolvedValue([
      { ...target, id: "t2", name: "Owner mobile", phone_number: "+919811111111", priority: 200 },
      target,
    ])
    renderWithQuery(<TransferTargetsCard />)
    const items = await screen.findAllByRole("listitem")
    expect(items[0]).toHaveTextContent("Front desk")
    expect(items[1]).toHaveTextContent("Owner mobile")
  })

  it("says what to do when there are none", async () => {
    vi.mocked(api.apiListTransferTargets).mockResolvedValue([])
    renderWithQuery(<TransferTargetsCard />)
    expect(await screen.findByText(/No transfer numbers yet/)).toBeInTheDocument()
  })

  it("rejects a number without a country code, then saves a valid one", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCreateTransferTarget).mockResolvedValue(target)
    renderWithQuery(<TransferTargetsCard />)
    await user.click(await screen.findByRole("button", { name: "Add number" }))
    const dialog = await screen.findByRole("dialog")
    await user.type(within(dialog).getByLabelText("Name"), "Sales")
    await user.type(within(dialog).getByLabelText("Phone number"), "9876543210")
    await user.click(within(dialog).getByRole("button", { name: "Add number" }))
    expect(api.apiCreateTransferTarget).not.toHaveBeenCalled()
    await user.clear(within(dialog).getByLabelText("Phone number"))
    await user.type(within(dialog).getByLabelText("Phone number"), "+919876543210")
    await user.click(within(dialog).getByRole("button", { name: "Add number" }))
    await waitFor(() =>
      expect(api.apiCreateTransferTarget).toHaveBeenCalledWith({ name: "Sales", phone_number: "+919876543210", priority: 100 }),
    )
  })

  it("lets someone without manage rights look but not change", async () => {
    signIn("AGENT", ["agents.read"])
    renderWithQuery(<TransferTargetsCard />)
    expect(await screen.findByText("Front desk")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Add number" })).not.toBeInTheDocument()
    expect(screen.getByRole("switch")).toBeDisabled()
  })
})
