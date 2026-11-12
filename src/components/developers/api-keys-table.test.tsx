import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import * as endpoints from "@/lib/api/endpoints"
import * as api from "@/lib/api/security"
import type { ApiKey, ApiKeyCreated } from "@/lib/types/api"
import { renderWithQuery, signIn } from "@/test/utils"
import { ApiKeysTable } from "./api-keys-table"

vi.mock("@/lib/api/security")
vi.mock("@/lib/api/endpoints", () => ({ apiRevokeApiKey: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString()

const key = (over: Partial<ApiKey> = {}): ApiKey => ({
  id: "k1",
  name: "Production backend",
  prefix: "ak_live_ab12",
  mode: "live",
  scopes: ["calls:read", "calls:write"],
  allowed_ips: [],
  last_used_at: iso(-1),
  expires_at: null,
  revoked_at: null,
  created_at: iso(-90),
  ...over,
})

describe("ApiKeysTable", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    signIn("OWNER")
    vi.spyOn(window, "confirm").mockReturnValue(true)
  })

  it("shows what each key can reach and from where", () => {
    renderWithQuery(
      <ApiKeysTable
        keys={[key(), key({ id: "k2", name: "Partner", allowed_ips: ["203.0.113.7/32"] }), key({ id: "k3", name: "Office", allowed_ips: ["10.0.0.0/8", "192.168.0.0/16"] })]}
        loading={false}
        onSecret={() => {}}
      />,
    )
    expect(screen.getByText("Any IP address")).toBeInTheDocument()
    expect(screen.getByText("Only from 203.0.113.7/32")).toBeInTheDocument()
    expect(screen.getByText("Only from 2 networks")).toHaveAttribute("title", "10.0.0.0/8, 192.168.0.0/16")
  })

  it("flags expiring and unused keys, and not revoked ones", () => {
    renderWithQuery(
      <ApiKeysTable
        keys={[
          key({ expires_at: iso(3.5) }),
          key({ id: "k2", name: "Old", last_used_at: iso(-60) }),
          key({ id: "k3", name: "Gone", revoked_at: iso(-1), last_used_at: null, created_at: iso(-90) }),
        ]}
        loading={false}
        onSecret={() => {}}
      />,
    )
    expect(screen.getByText("Expires in 4 days")).toBeInTheDocument()
    expect(screen.getByText("Unused for 30+ days")).toBeInTheDocument()
    expect(screen.getByText("Revoked")).toBeInTheDocument()
    expect(screen.queryByText("Never used")).not.toBeInTheDocument()
  })

  it("shows loading and empty states", () => {
    const { unmount } = renderWithQuery(<ApiKeysTable keys={[]} loading onSecret={() => {}} />)
    expect(screen.queryByText("No API keys yet.")).not.toBeInTheDocument()
    unmount()
    renderWithQuery(<ApiKeysTable keys={[]} loading={false} onSecret={() => {}} />)
    expect(screen.getByText("No API keys yet.")).toBeInTheDocument()
  })

  it("rotates with a grace period and hands the new secret to the page", async () => {
    const user = userEvent.setup()
    const onSecret = vi.fn()
    vi.mocked(api.apiRotateApiKey).mockResolvedValue({ ...key({ id: "k9" }), secret: "ak_live_NEWSECRET" } as ApiKeyCreated)
    renderWithQuery(<ApiKeysTable keys={[key()]} loading={false} onSecret={onSecret} />)

    await user.click(screen.getByRole("button", { name: /Rotate/ }))
    const dialog = await screen.findByRole("dialog")
    expect(within(dialog).getByLabelText("Keep it for 24 hours")).toBeChecked() // safe default: no downtime
    await user.click(within(dialog).getByLabelText("Keep it for 7 days"))
    await user.click(within(dialog).getByRole("button", { name: "Rotate key" }))

    await waitFor(() => expect(api.apiRotateApiKey).toHaveBeenCalledWith("k1", 168))
    await waitFor(() => expect(onSecret).toHaveBeenCalledWith("ak_live_NEWSECRET"))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("can stop the old key immediately", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiRotateApiKey).mockResolvedValue({ ...key({ id: "k9" }), secret: "s" } as ApiKeyCreated)
    renderWithQuery(<ApiKeysTable keys={[key()]} loading={false} onSecret={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Rotate/ }))
    await user.click(await screen.findByLabelText("Stop the old key now"))
    await user.click(screen.getByRole("button", { name: "Rotate key" }))
    await waitFor(() => expect(api.apiRotateApiKey).toHaveBeenCalledWith("k1", 0))
  })

  it("reports a failed rotation and keeps the dialog open to retry", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiRotateApiKey).mockRejectedValue(new Error("no"))
    renderWithQuery(<ApiKeysTable keys={[key()]} loading={false} onSecret={() => {}} />)
    await user.click(screen.getByRole("button", { name: /Rotate/ }))
    await user.click(await screen.findByRole("button", { name: "Rotate key" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("edits the name and IP limits, and blocks bad addresses", async () => {
    const user = userEvent.setup()
    vi.mocked(api.apiUpdateApiKey).mockResolvedValue(key())
    renderWithQuery(<ApiKeysTable keys={[key()]} loading={false} onSecret={() => {}} />)
    await user.click(screen.getByRole("button", { name: "Edit" }))
    const dialog = await screen.findByRole("dialog")
    const save = within(dialog).getByRole("button", { name: "Save" })

    const ips = within(dialog).getByLabelText("Only allow these IP addresses")
    await user.type(ips, "999.9.9.9")
    expect(within(dialog).getByRole("alert")).toHaveTextContent("999.9.9.9")
    expect(save).toBeDisabled()

    await user.clear(ips)
    await user.type(ips, "203.0.113.7, 10.0.0.0/8")
    const name = within(dialog).getByLabelText("Name")
    await user.clear(name)
    await user.type(name, "Renamed")
    await user.click(save)
    await waitFor(() =>
      expect(api.apiUpdateApiKey).toHaveBeenCalledWith("k1", { name: "Renamed", allowed_ips: ["203.0.113.7", "10.0.0.0/8"] }),
    )
  })

  it("revokes only after confirmation", async () => {
    const user = userEvent.setup()
    vi.mocked(endpoints.apiRevokeApiKey).mockResolvedValue(undefined)
    renderWithQuery(<ApiKeysTable keys={[key()]} loading={false} onSecret={() => {}} />)

    vi.spyOn(window, "confirm").mockReturnValueOnce(false)
    await user.click(screen.getByRole("button", { name: "Revoke" }))
    expect(endpoints.apiRevokeApiKey).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Revoke" }))
    await waitFor(() => expect(endpoints.apiRevokeApiKey).toHaveBeenCalledWith("k1", expect.anything()))
  })
})
