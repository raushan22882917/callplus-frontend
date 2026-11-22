import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as requests from "@/lib/api/number-requests"
import type { NumberRequest } from "@/lib/api/number-requests"
import * as endpoints from "@/lib/api/endpoints"
import { renderWithQuery, signIn } from "@/test/utils"
import PhoneNumbersPage from "@/app/(app)/phone-numbers/page"

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/api/number-requests", () => ({
  apiRequestNumber: vi.fn(),
  apiListNumberRequests: vi.fn(),
  apiCancelNumberRequest: vi.fn(),
  apiDeletePhoneNumber: vi.fn(),
}))
vi.mock("@/lib/api/endpoints", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/endpoints")>()),
  apiGetPhoneNumbers: vi.fn(),
  apiGetAIAgents: vi.fn(),
  apiRegisterPhoneNumber: vi.fn(),
}))

const req = (over: Partial<NumberRequest>): NumberRequest => ({
  id: "r1", status: "pending", note: null, admin_note: null, phone_number: null,
  created_at: "2026-11-20T10:00:00Z", resolved_at: null, ...over,
})
const apiError = (status: number, detail: string) =>
  Object.assign(new Error("x"), { isAxiosError: true, response: { status, data: { detail } } })

function mock({ numbers = [] as unknown[], list = [] as NumberRequest[] } = {}) {
  vi.mocked(endpoints.apiGetPhoneNumbers).mockResolvedValue(numbers as Awaited<ReturnType<typeof endpoints.apiGetPhoneNumbers>>)
  vi.mocked(endpoints.apiGetAIAgents).mockResolvedValue([])
  vi.mocked(requests.apiListNumberRequests).mockResolvedValue(list)
}

beforeEach(() => {
  vi.clearAllMocks()
  signIn("OWNER", ["agents.manage"])
})

describe("Phone numbers: requesting a number from CallPlus", () => {
  it("explains both options when there are no numbers, and keeps your own Exotel number as an option", async () => {
    mock()
    renderWithQuery(<PhoneNumbersPage />)
    expect(await screen.findByText(/Request a number and CallPlus will assign one to you, or connect your own Exotel account/)).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: "Request a number" }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole("button", { name: "Add your own Exotel number" }).length).toBeGreaterThan(0)
  })

  it("sends the note and closes the dialog", async () => {
    mock()
    vi.mocked(requests.apiRequestNumber).mockResolvedValue(req({ note: "Bengaluru" }))
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    await user.click((await screen.findAllByRole("button", { name: "Request a number" }))[0])
    const dialog = await screen.findByRole("dialog")
    await user.type(within(dialog).getByLabelText("Note (optional)"), "  Bengaluru  ")
    await user.click(within(dialog).getByRole("button", { name: "Send request" }))
    await waitFor(() => expect(requests.apiRequestNumber).toHaveBeenCalledWith("Bengaluru"))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("sends no note when it is left empty", async () => {
    mock()
    vi.mocked(requests.apiRequestNumber).mockResolvedValue(req({}))
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    await user.click((await screen.findAllByRole("button", { name: "Request a number" }))[0])
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Send request" }))
    await waitFor(() => expect(requests.apiRequestNumber).toHaveBeenCalledWith(null))
  })

  it("shows the API's message for a Free plan or limit error and keeps the dialog open", async () => {
    mock()
    vi.mocked(requests.apiRequestNumber).mockRejectedValue(apiError(422, "Numbers from CallPlus are on paid plans only."))
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    await user.click((await screen.findAllByRole("button", { name: "Request a number" }))[0])
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Send request" }))
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Numbers from CallPlus are on paid plans only.")
  })

  it("shows the API's message when a request is already pending", async () => {
    mock()
    vi.mocked(requests.apiRequestNumber).mockRejectedValue(apiError(409, "You already have a request waiting."))
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    await user.click((await screen.findAllByRole("button", { name: "Request a number" }))[0])
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Send request" }))
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("You already have a request waiting.")
  })

  it("lists requests with their state, and cancels a pending one", async () => {
    mock({
      list: [
        req({ id: "r1", status: "pending", note: "Pune" }),
        req({ id: "r2", status: "assigned", phone_number: "+918071111111" }),
        req({ id: "r3", status: "declined", admin_note: "No Pune numbers right now" }),
        req({ id: "r4", status: "cancelled" }),
      ],
    })
    vi.mocked(requests.apiCancelNumberRequest).mockResolvedValue(req({ id: "r1", status: "cancelled" }))
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    const block = (await screen.findByRole("heading", { name: "Your requests" })).closest("section")!
    expect(within(block).getByText("Pending")).toBeInTheDocument()
    expect(within(block).getByText("Assigned")).toBeInTheDocument()
    expect(within(block).getByText("+918071111111")).toBeInTheDocument()
    expect(within(block).getByText("Declined")).toBeInTheDocument()
    expect(within(block).getByText(/No Pune numbers right now/)).toBeInTheDocument()
    expect(within(block).getByText("Cancelled")).toBeInTheDocument()
    const cancels = within(block).getAllByRole("button", { name: /Cancel request/ })
    expect(cancels).toHaveLength(1)
    await user.click(cancels[0])
    await waitFor(() => expect(vi.mocked(requests.apiCancelNumberRequest).mock.calls[0][0]).toBe("r1"))
  })

  it("labels a CallPlus number and gives it back after confirming", async () => {
    mock({
      numbers: [
        { id: "pn1", e164_number: "+918071111111", provider: "exotel", ai_agent_id: null, created_at: "2026-11-20T10:00:00Z", platform_owned: true },
        { id: "pn2", e164_number: "+918072222222", provider: "exotel", ai_agent_id: null, created_at: "2026-11-20T10:00:00Z", platform_owned: false },
      ],
    })
    vi.mocked(requests.apiDeletePhoneNumber).mockResolvedValue()
    const user = userEvent.setup()
    renderWithQuery(<PhoneNumbersPage />)
    expect(await screen.findByText("Provided by CallPlus")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Remove +918072222222" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Give back +918071111111" }))
    const dialog = await screen.findByRole("dialog")
    await user.click(within(dialog).getByRole("button", { name: "Give back" }))
    await waitFor(() => expect(requests.apiDeletePhoneNumber).toHaveBeenCalledWith("pn1"))
  })
})
