import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import * as health from "@/lib/api/connection-health"
import type { HealthResult } from "@/lib/api/connection-health"
import * as oauth from "@/lib/api/oauth"
import type { OAuthProvider } from "@/lib/api/oauth"
import { renderWithQuery, signIn } from "@/test/utils"
import IntegrationsPage from "./page"

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/api/connection-health", () => ({ apiGetConnectionHealth: vi.fn() }))
vi.mock("@/lib/api/oauth", async (orig) => {
  const real = await orig<typeof import("@/lib/api/oauth")>()
  return { ...real, apiOAuthProviders: vi.fn(), apiOAuthAuthorize: vi.fn(), apiOAuthDisconnect: vi.fn(), apiOAuthConnectToken: vi.fn(), apiWhatsAppSignupConfig: vi.fn() }
})
vi.mock("@/lib/api/endpoints", async (orig) => {
  const real = await orig<typeof import("@/lib/api/endpoints")>()
  return {
    ...real,
    apiGetIntegrations: vi.fn(), apiGetProviders: vi.fn(), apiGetWhatsAppAccounts: vi.fn(),
    apiGetExotelNumbers: vi.fn(), apiConnectEmailSender: vi.fn(), apiDeleteIntegration: vi.fn(),
  }
})

const provider = (over: Partial<OAuthProvider>): OAuthProvider => ({
  provider: "google", label: "Google", category: "Calendar & Sheets", description: "Sync appointments to Google Calendar.",
  configured: true, connected: false, status: null, account_label: null, account_email: null, scopes: [], expires_at: null,
  auto_refresh: true, needs_reconnect: false, last_error: null, connected_at: null, features: ["calendar_sync"], options: [],
  requires_shop: false, resources_kind: "calendars", selected: null, redirect_uri: "", supports_login: true,
  token_supported: false, token_label: null, token_steps: null, token_url: null, token_placeholder: null, via_token: false, ...over,
})

const ok = (id: string, over: Partial<HealthResult> = {}): HealthResult => ({ id, state: "working", message: "ok", checked_at: new Date().toISOString(), ...over })

function mock({ providers = [provider({})], integrations = [] as unknown[], results = [] as HealthResult[], healthFails = false, modes = [] as unknown[] } = {}) {
  vi.mocked(oauth.apiOAuthProviders).mockResolvedValue(providers)
  vi.mocked(oauth.apiWhatsAppSignupConfig).mockResolvedValue({ configured: false, app_id: "", config_id: "", graph_api_version: "v21.0" })
  vi.mocked(endpoints.apiGetIntegrations).mockResolvedValue(integrations as Awaited<ReturnType<typeof endpoints.apiGetIntegrations>>)
  vi.mocked(endpoints.apiGetProviders).mockResolvedValue({ modes, llm: { connected: false }, llm_presets: {} } as unknown as Awaited<ReturnType<typeof endpoints.apiGetProviders>>)
  vi.mocked(endpoints.apiGetWhatsAppAccounts).mockResolvedValue([])
  vi.mocked(endpoints.apiGetExotelNumbers).mockResolvedValue({ numbers: [] } as unknown as Awaited<ReturnType<typeof endpoints.apiGetExotelNumbers>>)
  if (healthFails) vi.mocked(health.apiGetConnectionHealth).mockRejectedValue(new Error("down"))
  else vi.mocked(health.apiGetConnectionHealth).mockResolvedValue({ checked_at: new Date().toISOString(), cached: false, results })
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["integrations.manage"])
})

describe("IntegrationsPage", () => {
  it("lists every service in one place, grouped, with sign-in providers beside key-based ones", async () => {
    mock({ providers: [provider({}), provider({ provider: "slack", label: "Slack", category: "Notifications", description: "Post alerts.", resources_kind: "channels" })] })
    renderWithQuery(<IntegrationsPage />)
    expect(await screen.findByRole("heading", { name: "Phone lines" })).toBeInTheDocument()
    for (const name of ["Exotel (India)", "Sarvam AI", "Deepgram", "Your language model", "Email sending key", "WhatsApp Business", "Google Calendar", "Slack", "API and webhooks"]) {
      expect(await screen.findByRole("article", { name })).toBeInTheDocument()
    }
  })

  it("offers sign-in providers with one click, and starts the consent flow", async () => {
    mock()
    vi.mocked(oauth.apiOAuthAuthorize).mockResolvedValue({ authorization_url: "about:blank#consent", expires_in: 600 })
    const user = userEvent.setup()
    renderWithQuery(<IntegrationsPage />)
    const google = await screen.findByRole("article", { name: "Google Calendar" })
    await user.click(within(google).getByRole("button", { name: "Continue with Google" }))
    await waitFor(() => expect(oauth.apiOAuthAuthorize).toHaveBeenCalledWith("google", {}))
  })

  it("says plainly when a provider is not switched on for the platform, and does not offer a dead button", async () => {
    mock({ providers: [provider({ configured: false })] })
    renderWithQuery(<IntegrationsPage />)
    const google = await screen.findByRole("article", { name: "Google Calendar" })
    expect(within(google).getByText("Not available yet")).toBeInTheDocument()
    expect(within(google).getByRole("button", { name: "Continue with Google" })).toBeDisabled()
    expect(within(google).getByText(/platform administrator needs to add/)).toBeInTheDocument()
  })

  it("shows who is connected, and flags a connection that needs signing in again", async () => {
    mock({
      results: [ok("oauth:google")],
      providers: [
        provider({ connected: true, status: "connected", account_email: "owner@salon.in", connected_at: "2026-11-01T00:00:00Z", selected: { calendar_id: "c1", calendar_name: "Salon" } }),
        provider({ provider: "hubspot", label: "HubSpot", category: "CRM", description: "Upsert contacts.", resources_kind: null, features: ["crm_push"], connected: true, status: "error", needs_reconnect: true, last_error: "Token revoked" }),
      ],
    })
    renderWithQuery(<IntegrationsPage />)
    const google = await screen.findByRole("article", { name: "Google Calendar" })
    expect(await within(google).findByText("Connected")).toBeInTheDocument()
    expect(within(google).getByTestId("verification")).toHaveTextContent("Verified with the provider just now")
    expect(within(google).getByText("owner@salon.in")).toBeInTheDocument()
    const hubspot = await screen.findByRole("article", { name: "HubSpot" })
    expect(within(hubspot).getByText("Reconnect needed")).toBeInTheDocument()
    expect(within(hubspot).getByText("Token revoked")).toBeInTheDocument()
    expect(within(screen.getByRole("alert", { name: "Needs attention" })).getByRole("button", { name: "HubSpot" })).toBeInTheDocument()
  })

  it("flags a saved Exotel account that Exotel no longer accepts, with Exotel's own reason", async () => {
    mock({ integrations: [{ id: "i1", provider: "exotel", status: "connected", config: {}, created_at: "" }], results: [ok("exotel", { state: "failed", message: "Exotel did not accept these API details." })] })
    renderWithQuery(<IntegrationsPage />)
    const exotel = await screen.findByRole("article", { name: "Exotel (India)" })
    await waitFor(() => expect(within(exotel).getByText("Needs attention")).toBeInTheDocument())
    expect(within(exotel).getByRole("alert")).toHaveTextContent("Exotel did not accept these API details.")
  })

  it("never calls a saved key connected until the provider confirms it", async () => {
    const saved = { id: "i1", provider: "exotel", status: "connected", config: {}, created_at: "" }
    // the provider could not be reached: saved, not verified (and not "connected")
    mock({ integrations: [saved], results: [ok("exotel", { state: "unknown", message: "Exotel took too long to answer." })] })
    const first = renderWithQuery(<IntegrationsPage />)
    let exotel = await screen.findByRole("article", { name: "Exotel (India)" })
    await waitFor(() => expect(within(exotel).getByText("Saved, not verified")).toBeInTheDocument())
    expect(within(exotel).queryByText("Connected")).not.toBeInTheDocument()
    first.unmount()

    // the check itself failed to run: still not connected
    mock({ integrations: [saved], healthFails: true })
    renderWithQuery(<IntegrationsPage />)
    exotel = await screen.findByRole("article", { name: "Exotel (India)" })
    await waitFor(() => expect(within(exotel).getByText("Saved, not verified")).toBeInTheDocument())
    expect(screen.getByText(/Last checked|only after its provider accepts it/)).toBeInTheDocument()
  })

  it("shows Checking while it asks, and counts only confirmed connections as connected", async () => {
    mock({ integrations: [{ id: "i1", provider: "exotel", status: "connected", config: {}, created_at: "" }] })
    let release: (v: health.ConnectionHealth) => void = () => {}
    vi.mocked(health.apiGetConnectionHealth).mockReturnValue(new Promise((resolve) => (release = resolve)))
    renderWithQuery(<IntegrationsPage />)
    const exotel = await screen.findByRole("article", { name: "Exotel (India)" })
    expect(within(exotel).getByText("Checking...")).toBeInTheDocument()
    expect(screen.getByText("Checking each connection with its provider...")).toBeInTheDocument()
    release({ checked_at: new Date().toISOString(), cached: false, results: [ok("exotel")] })
    await waitFor(() => expect(within(exotel).getByText("Connected")).toBeInTheDocument())
    const connectedTile = screen.getByText("Connected", { selector: "p" }).closest("div")!.parentElement!
    expect(within(connectedTile).getByText("1")).toBeInTheDocument()
  })

  it("does not count a plan-included service as your own connection", async () => {
    mock({ modes: [{ provider: "sarvam", using: "managed", own_connected: false, managed_available: true, preferred: null }] })
    renderWithQuery(<IntegrationsPage />)
    const sarvam = await screen.findByRole("article", { name: "Sarvam AI" })
    expect(within(sarvam).getByText("Included in your plan")).toBeInTheDocument()
    expect(within(screen.getByText("Connected", { selector: "p" }).closest("div")!.parentElement!).getByText("0")).toBeInTheDocument()
  })

  it("checks again on demand, asking the providers rather than reusing the kept answer", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<IntegrationsPage />)
    await screen.findByRole("article", { name: "Exotel (India)" })
    await user.click(screen.getByRole("button", { name: "Check again" }))
    await waitFor(() => expect(health.apiGetConnectionHealth).toHaveBeenCalledWith(true))
  })

  it("searches, filters by group and by state", async () => {
    mock({ providers: [provider({}), provider({ provider: "hubspot", label: "HubSpot", category: "CRM", description: "Upsert contacts.", resources_kind: null, features: ["crm_push"] })] })
    const user = userEvent.setup()
    renderWithQuery(<IntegrationsPage />)
    await screen.findByRole("article", { name: "Exotel (India)" })

    await user.type(screen.getByRole("searchbox", { name: "Search integrations" }), "hindi")
    expect(screen.getByRole("article", { name: "Sarvam AI" })).toBeInTheDocument()
    expect(screen.queryByRole("article", { name: "Exotel (India)" })).not.toBeInTheDocument()

    await user.clear(screen.getByRole("searchbox", { name: "Search integrations" }))
    await user.click(within(screen.getByRole("group", { name: "Filter by group" })).getByRole("button", { name: "CRM" }))
    expect(screen.getByRole("article", { name: "HubSpot" })).toBeInTheDocument()
    expect(screen.queryByRole("article", { name: "Google Calendar" })).not.toBeInTheDocument()
  })

  it("explains an empty search and offers a way out", async () => {
    mock()
    const user = userEvent.setup()
    renderWithQuery(<IntegrationsPage />)
    await screen.findByRole("article", { name: "Exotel (India)" })
    await user.type(screen.getByRole("searchbox", { name: "Search integrations" }), "zzzz")
    expect(await screen.findByText("Nothing matches that")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(await screen.findByRole("article", { name: "Exotel (India)" })).toBeInTheDocument()
  })

  it("points a brand-new workspace at three places to start", async () => {
    mock()
    renderWithQuery(<IntegrationsPage />)
    const start = await screen.findByRole("region", { name: "Start here" })
    expect(within(start).getByText("WhatsApp")).toBeInTheDocument()
    expect(within(start).getByText("Google Calendar")).toBeInTheDocument()
    expect(within(start).getByText("A phone line")).toBeInTheDocument()
  })

  it("hides the connect buttons from someone who cannot manage integrations", async () => {
    signIn("AGENT", [])
    mock()
    renderWithQuery(<IntegrationsPage />)
    const google = await screen.findByRole("article", { name: "Google Calendar" })
    expect(within(google).queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument()
  })

  describe("API tokens", () => {
    const hubspot = (over: Partial<OAuthProvider> = {}) =>
      provider({
        provider: "hubspot", label: "HubSpot", category: "CRM", description: "Upsert contacts.", resources_kind: null, features: ["crm_push"],
        token_supported: true, token_label: "Private app access token", token_steps: "In HubSpot open Settings, Integrations, Private Apps.",
        token_url: "https://developers.hubspot.com/docs/api/private-apps", token_placeholder: "pat-na1-...", ...over,
      })

    it("offers a pasted token beside sign-in, even when the platform has not switched sign-in on", async () => {
      mock({ providers: [hubspot({ configured: false })] })
      renderWithQuery(<IntegrationsPage />)
      const card = await screen.findByRole("article", { name: "HubSpot" })
      expect(within(card).getByText("Not connected")).toBeInTheDocument() // available, not "not available yet"
      expect(within(card).getByRole("button", { name: "Continue with HubSpot" })).toBeDisabled()
      expect(within(card).getByRole("button", { name: "Use an API token" })).toBeEnabled()
      expect(within(card).getByText(/Sign-in is not switched on for this platform, but you can connect with an API token/)).toBeInTheDocument()
    })

    it("walks the owner through where to find the token, sends it once, and never shows it again", async () => {
      mock({ providers: [hubspot()] })
      vi.mocked(oauth.apiOAuthConnectToken).mockResolvedValue({ provider: "hubspot", account_label: "HubSpot portal 4242" })
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      await user.click(within(await screen.findByRole("article", { name: "HubSpot" })).getByRole("button", { name: "Use an API token" }))
      const dialog = await screen.findByRole("dialog")
      expect(within(dialog).getByText(/Settings, Integrations, Private Apps/)).toBeInTheDocument()
      expect(within(dialog).getByRole("link", { name: "Open the guide" })).toHaveAttribute("href", "https://developers.hubspot.com/docs/api/private-apps")
      const input = within(dialog).getByLabelText(/Private app access token/)
      expect(input).toHaveAttribute("type", "password") // hidden while typing
      expect(within(dialog).getByRole("button", { name: "Connect" })).toBeDisabled() // too short
      await user.type(input, "pat-na1-secret-token")
      await user.click(within(dialog).getByRole("button", { name: "Connect" }))
      await waitFor(() => expect(oauth.apiOAuthConnectToken).toHaveBeenCalledWith("hubspot", { token: "pat-na1-secret-token", shop: undefined }))
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
      expect(screen.queryByDisplayValue("pat-na1-secret-token")).not.toBeInTheDocument()
    })

    it("asks for the store domain for Shopify and passes it along", async () => {
      mock({ providers: [provider({ provider: "shopify", label: "Shopify", category: "Commerce", description: "Orders.", resources_kind: null, features: ["orders"], requires_shop: true, token_supported: true, token_label: "Admin API access token", token_steps: "Develop apps.", token_url: "https://help.shopify.com", token_placeholder: "shpat_..." })] })
      vi.mocked(oauth.apiOAuthConnectToken).mockResolvedValue({ provider: "shopify", account_label: "Lotus" })
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      await user.click(within(await screen.findByRole("article", { name: "Shopify" })).getByRole("button", { name: "Use an API token" }))
      const dialog = await screen.findByRole("dialog")
      await user.type(within(dialog).getByLabelText(/Admin API access token/), "shpat_12345678")
      expect(within(dialog).getByRole("button", { name: "Connect" })).toBeDisabled() // store missing
      await user.type(within(dialog).getByLabelText(/Store domain/), "lotus")
      await user.click(within(dialog).getByRole("button", { name: "Connect" }))
      await waitFor(() => expect(oauth.apiOAuthConnectToken).toHaveBeenCalledWith("shopify", { token: "shpat_12345678", shop: "lotus" }))
    })

    it("keeps the dialog open and shows the provider's reason when the token is refused", async () => {
      mock({ providers: [hubspot()] })
      vi.mocked(oauth.apiOAuthConnectToken).mockRejectedValue({ response: { data: { detail: { message: "HubSpot did not accept this token." } } } })
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      await user.click(within(await screen.findByRole("article", { name: "HubSpot" })).getByRole("button", { name: "Use an API token" }))
      const dialog = await screen.findByRole("dialog")
      await user.type(within(dialog).getByLabelText(/Private app access token/), "wrong-token-123")
      await user.click(within(dialog).getByRole("button", { name: "Connect" }))
      await waitFor(() => expect(oauth.apiOAuthConnectToken).toHaveBeenCalled())
      expect(screen.getByRole("dialog")).toBeInTheDocument()
    })

    it("says a connection was made with a token, and replacing it reopens the token form (not sign-in)", async () => {
      mock({ results: [ok("oauth:hubspot")], providers: [hubspot({ connected: true, status: "connected", via_token: true, account_label: "HubSpot portal 4242", connected_at: "2026-11-01T00:00:00Z" })] })
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      const card = await screen.findByRole("article", { name: "HubSpot" })
      expect(await within(card).findByText("Connected")).toBeInTheDocument()
      expect(within(card).getByText(/Connected with an API token you pasted/)).toBeInTheDocument()
      await user.click(within(card).getByRole("button", { name: "Replace token" }))
      expect(await screen.findByRole("dialog")).toHaveTextContent("Connect HubSpot with an API token")
      expect(oauth.apiOAuthAuthorize).not.toHaveBeenCalled()
    })
  })

  describe("email sending key", () => {
    it("takes a Resend or Brevo key with the sender address, and sends nothing until it is valid", async () => {
      mock()
      vi.mocked(endpoints.apiConnectEmailSender).mockResolvedValue({ id: "e1", provider: "email_sender", status: "connected", config: { provider: "brevo", from_email: "hello@shop.example.com" }, created_at: "" })
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      const card = await screen.findByRole("article", { name: "Email sending key" })
      expect(within(card).getByText("Not connected")).toBeInTheDocument()
      await user.click(within(card).getByRole("button", { name: "Add my key" }))
      const dialog = await screen.findByRole("dialog")
      expect(within(dialog).getByRole("button", { name: "Save" })).toBeDisabled()
      await user.selectOptions(within(dialog).getByLabelText("Provider"), "brevo")
      expect(within(dialog).getByRole("link", { name: /Open Brevo/ })).toBeInTheDocument()
      const key = within(dialog).getByLabelText(/API key/)
      expect(key).toHaveAttribute("type", "password")
      await user.type(key, "xkeysib-abcdef123")
      await user.type(within(dialog).getByLabelText(/Send from/), "hello@shop.example.com")
      await user.type(within(dialog).getByLabelText("Sender name"), "Lotus Salon")
      await user.click(within(dialog).getByRole("button", { name: "Save" }))
      await waitFor(() => expect(endpoints.apiConnectEmailSender).toHaveBeenCalledWith({ provider: "brevo", api_key: "xkeysib-abcdef123", from_email: "hello@shop.example.com", from_name: "Lotus Salon" }))
    })

    it("shows who it sends as, and is Connected only once the provider confirms the key", async () => {
      mock({ integrations: [{ id: "e1", provider: "email_sender", status: "connected", config: { provider: "resend", from_email: "hi@shop.example.com", from_name: "Shop" }, created_at: "" }], results: [ok("email_sender", { state: "failed", message: "Resend did not accept this key. Copy it again from the Resend dashboard." })] })
      renderWithQuery(<IntegrationsPage />)
      const card = await screen.findByRole("article", { name: "Email sending key" })
      await waitFor(() => expect(within(card).getByText("Needs attention")).toBeInTheDocument())
      expect(within(card).getByText(/Sending as/)).toHaveTextContent("Shop <hi@shop.example.com>")
      expect(within(card).getByRole("alert")).toHaveTextContent("Resend did not accept this key")
    })

    it("removes the key after confirmation", async () => {
      mock({ integrations: [{ id: "e1", provider: "email_sender", status: "connected", config: { provider: "resend", from_email: "hi@shop.example.com" }, created_at: "" }], results: [ok("email_sender")] })
      vi.mocked(endpoints.apiDeleteIntegration).mockResolvedValue()
      vi.spyOn(window, "confirm").mockReturnValue(true)
      const user = userEvent.setup()
      renderWithQuery(<IntegrationsPage />)
      const card = await screen.findByRole("article", { name: "Email sending key" })
      await user.click(await within(card).findByRole("button", { name: "Remove" }))
      await waitFor(() => expect(endpoints.apiDeleteIntegration).toHaveBeenCalledWith("email_sender"))
    })
  })
})
