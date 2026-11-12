import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import * as endpoints from "@/lib/api/endpoints"
import { renderWithQuery } from "@/test/utils"
import { SmsDraftButton } from "./sms-draft"

vi.mock("@/lib/api/endpoints", () => ({ apiDraftCampaignSms: vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function Harness() {
  const [body, setBody] = useState("")
  return (
    <>
      <SmsDraftButton body={body} onApply={setBody} />
      <output data-testid="body">{body}</output>
    </>
  )
}

beforeEach(() => vi.clearAllMocks())

describe("SmsDraftButton", () => {
  it("writes a draft from the request and only uses it when the person says so", async () => {
    vi.mocked(endpoints.apiDraftCampaignSms).mockResolvedValue({ body: "Hi {{first_name}}, see you tomorrow at 4." })
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    await user.click(screen.getByRole("button", { name: "Write with AI" }))
    await user.type(screen.getByLabelText("What the SMS should say"), "Remind them about tomorrow")
    await user.click(screen.getByRole("button", { name: "Write it" }))
    expect(await screen.findByTestId("sms-draft")).toHaveTextContent("see you tomorrow at 4")
    expect(endpoints.apiDraftCampaignSms).toHaveBeenCalledWith({ instruction: "Remind them about tomorrow", current_body: "" })
    expect(screen.getByTestId("body")).toBeEmptyDOMElement()
    await user.click(screen.getByRole("button", { name: "Use this" }))
    await waitFor(() => expect(screen.getByTestId("body")).toHaveTextContent("Hi {{first_name}}, see you tomorrow at 4."))
  })

  it("will not ask the AI with nothing to go on", async () => {
    const user = userEvent.setup()
    renderWithQuery(<Harness />)
    await user.click(screen.getByRole("button", { name: "Write with AI" }))
    expect(screen.getByRole("button", { name: "Write it" })).toBeDisabled()
  })
})
