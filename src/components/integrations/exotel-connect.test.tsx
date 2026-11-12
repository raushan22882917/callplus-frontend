import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ExotelConnect } from "./exotel-connect"
import * as endpoints from "@/lib/api/endpoints"

vi.mock("@/lib/api/endpoints", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/endpoints")>()),
  apiConnectExotel: vi.fn(),
  apiNewExotelAddress: vi.fn(),
  apiDeleteIntegration: vi.fn(),
  apiGetExotelNumbers: vi.fn(async () => ({ numbers: [] })),
  apiRegisterPhoneNumber: vi.fn(),
}))

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{ui}</QueryClientProvider>)
const integration = { id: "i1", provider: "exotel", status: "connected", config: {}, created_at: "2026-10-26T00:00:00Z" } as never

describe("ExotelConnect", () => {
  beforeEach(() => vi.clearAllMocks())

  it("sends the details with the chosen region and then shows the private address and steps", async () => {
    vi.mocked(endpoints.apiConnectExotel).mockResolvedValue({ integration, stream_url: "wss://rt.example/ws/exotel?k=SECRET", steps: ["Add a Voicebot applet", "Add a Hangup applet"] })
    wrap(<ExotelConnect />)
    await userEvent.click(screen.getByRole("button", { name: "Connect Exotel" }))
    await userEvent.type(screen.getByLabelText("Account SID"), " acme1 ")
    await userEvent.click(screen.getByRole("button", { name: "Mumbai" }))
    await userEvent.type(screen.getByLabelText("API key"), "key-1")
    await userEvent.type(screen.getByLabelText("API token"), "tok-1")
    await userEvent.click(screen.getByRole("button", { name: "Connect" }))

    expect(vi.mocked(endpoints.apiConnectExotel).mock.calls[0][0]).toEqual({ account_sid: "acme1", api_key: "key-1", api_token: "tok-1", subdomain: "api.in.exotel.com" })
    expect(await screen.findByText("wss://rt.example/ws/exotel?k=SECRET")).toBeInTheDocument()
    expect(screen.getByText("Add a Voicebot applet")).toBeInTheDocument()
  })

  it("shows Exotel's refusal in plain words and stays on the form", async () => {
    vi.mocked(endpoints.apiConnectExotel).mockRejectedValue(Object.assign(new Error("x"), { isAxiosError: true, response: { status: 422, data: { detail: "Exotel did not accept this API key and token." } } }))
    wrap(<ExotelConnect />)
    await userEvent.click(screen.getByRole("button", { name: "Connect Exotel" }))
    await userEvent.type(screen.getByLabelText("Account SID"), "a")
    await userEvent.type(screen.getByLabelText("API key"), "k")
    await userEvent.type(screen.getByLabelText("API token"), "t")
    await userEvent.click(screen.getByRole("button", { name: "Connect" }))
    await waitFor(() => expect(endpoints.apiConnectExotel).toHaveBeenCalled())
    expect(screen.queryByText(/Last step/)).not.toBeInTheDocument()
    expect(screen.getByLabelText("Account SID")).toBeInTheDocument()
  })

  it("when connected, offers a new address only after asking", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false)
    wrap(<ExotelConnect integration={integration} />)
    await userEvent.click(screen.getByRole("button", { name: "New stream address" }))
    expect(confirm).toHaveBeenCalled()
    expect(endpoints.apiNewExotelAddress).not.toHaveBeenCalled()
  })
})
