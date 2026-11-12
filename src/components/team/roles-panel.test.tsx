import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as api from "@/lib/api/roles"
import { renderWithQuery } from "@/test/utils"
import { RolesPanel } from "./roles-panel"

vi.mock("@/lib/api/roles", async (orig) => {
  const real = await orig<typeof import("@/lib/api/roles")>()
  return { ...real, apiListRoles: vi.fn(), apiListPermissions: vi.fn(), apiCreateRole: vi.fn(), apiUpdateRole: vi.fn(), apiDeleteRole: vi.fn() }
})
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.apiListRoles).mockResolvedValue([
    { id: "r1", name: "AGENT", is_system: true, permission_codes: ["calls.read"] },
    { id: "r2", name: "Night lead", is_system: false, permission_codes: ["calls.read", "tickets.read"] },
  ])
  vi.mocked(api.apiListPermissions).mockResolvedValue([
    { code: "calls.read", description: "See calls" },
    { code: "calls.manage", description: "Place and end calls" },
    { code: "tickets.read", description: "See tickets" },
  ])
})

describe("RolesPanel", () => {
  it("lists built-in and custom roles, and only lets you change custom ones", async () => {
    renderWithQuery(<RolesPanel canManage />)
    expect(await screen.findByText("Agent")).toBeInTheDocument()
    expect(screen.getByText("Built in")).toBeInTheDocument()
    expect(screen.getByText("Custom")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "View" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Edit/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Delete Night lead" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Delete AGENT" })).not.toBeInTheDocument()
  })

  it("hides every change for someone who cannot manage users", async () => {
    renderWithQuery(<RolesPanel canManage={false} />)
    await screen.findByText("Night lead")
    expect(screen.queryByRole("button", { name: "New role" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Delete/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: "View" })).toHaveLength(2)
  })

  it("creates a role with the permissions that were ticked", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiCreateRole).mockResolvedValue({ id: "r3", name: "Floor lead", is_system: false, permission_codes: [] })
    renderWithQuery(<RolesPanel canManage />)
    await user.click(await screen.findByRole("button", { name: "New role" }))
    const dialog = await screen.findByRole("dialog")
    const save = within(dialog).getByRole("button", { name: "Create role" })
    expect(save).toBeDisabled()
    await user.type(within(dialog).getByLabelText("Role name"), "Floor lead")
    await user.click(await within(dialog).findByLabelText("manage"))
    await user.click(save)
    await waitFor(() => expect(api.apiCreateRole).toHaveBeenCalledWith({ name: "Floor lead", permission_codes: ["calls.manage"] }))
  })

  it("shows a built-in role's permissions but offers no way to save", async () => {
    const user = userEvent.setup()
    renderWithQuery(<RolesPanel canManage />)
    await user.click(await screen.findByRole("button", { name: "View" }))
    const dialog = await screen.findByRole("dialog")
    expect(await within(dialog).findAllByRole("checkbox")).toHaveLength(3)
    expect(within(dialog).queryByRole("button", { name: /Save role/ })).not.toBeInTheDocument()
    for (const box of within(dialog).getAllByRole("checkbox")) expect(box).toBeDisabled()
  })
})
