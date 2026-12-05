import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import { renderWithQuery } from "@/test/utils"
import { ConferencePanel } from "./conference-panel"

vi.mock("@/lib/api/endpoints", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/endpoints")>()),
  apiGetConference: vi.fn(),
  apiConferenceMemberAction: vi.fn(),
  apiJoinConference: vi.fn(),
  apiEndConference: vi.fn(),
}))

const room: endpoints.ConferenceRoom = {
  active: true,
  seconds_running: 75,
  members: [
    { member_id: "7", role: "caller", number: "+919811112222", muted: false, on_hold: false, seconds_in_call: 70 },
    { member_id: "8", role: "agent", number: "+919800000001", muted: true, on_hold: false, seconds_in_call: 40 },
  ],
}

beforeEach(() => {
  vi.mocked(endpoints.apiGetConference).mockResolvedValue(room)
  vi.mocked(endpoints.apiConferenceMemberAction).mockResolvedValue()
  vi.mocked(endpoints.apiJoinConference).mockResolvedValue({ ringing: "+919822233344", mode: "listen" })
})

describe("ConferencePanel", () => {
  it("shows nothing for a call that is not live", () => {
    const { container } = renderWithQuery(<ConferencePanel callId="c1" live={false} />)
    expect(container).toBeEmptyDOMElement()
    expect(endpoints.apiGetConference).not.toHaveBeenCalled()
  })

  it("lists who is on the call and mutes or unmutes them", async () => {
    const user = userEvent.setup()
    renderWithQuery(<ConferencePanel callId="c1" live />)
    expect(await screen.findByText("Caller")).toBeInTheDocument()
    expect(screen.getByText(/\+919800000001 · muted/)).toBeInTheDocument()

    await user.click(screen.getAllByRole("button", { name: "Mute" })[0])
    expect(endpoints.apiConferenceMemberAction).toHaveBeenCalledWith("c1", "7", "mute")
    await user.click(screen.getByRole("button", { name: "Unmute" }))
    expect(endpoints.apiConferenceMemberAction).toHaveBeenCalledWith("c1", "8", "unmute")
  })

  it("rings your phone to listen in", async () => {
    const user = userEvent.setup()
    renderWithQuery(<ConferencePanel callId="c1" live />)
    const listen = await screen.findByRole("button", { name: /listen in/i })
    expect(listen).toBeDisabled()
    await user.type(screen.getByLabelText("Your phone number"), "9822233344")
    await user.click(listen)
    expect(endpoints.apiJoinConference).toHaveBeenCalledWith("c1", { phone_number: "9822233344", mode: "listen" })
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("nobody on the call will hear you"))
  })
})
