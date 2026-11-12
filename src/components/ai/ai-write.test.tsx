import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AiWrite } from "./ai-write"
import * as endpoints from "@/lib/api/endpoints"

vi.mock("@/lib/api/endpoints", async (orig) => ({ ...(await orig<typeof import("@/lib/api/endpoints")>()), apiAiWrite: vi.fn() }))

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{ui}</QueryClientProvider>)

describe("AiWrite", () => {
  beforeEach(() => vi.clearAllMocks())

  it("drafts from a few words and only changes the box when the person chooses to use it", async () => {
    vi.mocked(endpoints.apiAiWrite).mockResolvedValue({ text: "Namaste, Apna Salon." })
    const onApply = vi.fn()
    wrap(<AiWrite kind="greeting" value="" onApply={onApply} context={{ Shop: "Apna Salon" }} />)
    await userEvent.click(screen.getByRole("button", { name: "Write with AI" }))
    await userEvent.type(screen.getByLabelText("What should it write?"), "friendly opening")
    await userEvent.click(screen.getByRole("button", { name: "Write" }))
    expect(await screen.findByDisplayValue("Namaste, Apna Salon.")).toBeInTheDocument()
    expect(onApply).not.toHaveBeenCalled()
    expect(vi.mocked(endpoints.apiAiWrite).mock.calls[0][0]).toEqual({ kind: "greeting", instruction: "friendly opening", current_text: "", context: { Shop: "Apna Salon" } })
    await userEvent.click(screen.getByRole("button", { name: "Use this" }))
    expect(onApply).toHaveBeenCalledWith("Namaste, Apna Salon.")
  })

  it("offers one-tap rewrites when there is already text, and sends that text along", async () => {
    vi.mocked(endpoints.apiAiWrite).mockResolvedValue({ text: "Short." })
    wrap(<AiWrite kind="reply" value="A very long reply that rambles on" onApply={vi.fn()} />)
    await userEvent.click(screen.getByRole("button", { name: "Write with AI" }))
    await userEvent.click(screen.getByRole("button", { name: "Make it shorter" }))
    await waitFor(() => expect(endpoints.apiAiWrite).toHaveBeenCalled())
    const sent = vi.mocked(endpoints.apiAiWrite).mock.calls[0][0]
    expect(sent.current_text).toBe("A very long reply that rambles on")
    expect(sent.instruction).toMatch(/shorter/i)
  })

  it("says what went wrong and keeps the box untouched", async () => {
    vi.mocked(endpoints.apiAiWrite).mockRejectedValue(Object.assign(new Error("x"), { isAxiosError: true, response: { status: 502, data: { detail: "The AI helper is busy right now. Please try again in a moment." } } }))
    const onApply = vi.fn()
    wrap(<AiWrite kind="note" value="call went well" onApply={onApply} />)
    await userEvent.click(screen.getByRole("button", { name: "Write with AI" }))
    await userEvent.click(screen.getByRole("button", { name: "Improve it" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("busy right now")
    expect(screen.getByRole("button", { name: "Use this" })).toBeDisabled()
    expect(onApply).not.toHaveBeenCalled()
  })
})
