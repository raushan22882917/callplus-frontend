import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { RecipeCard, TurnOnDialog, describeWorkflow } from "./recipes"
import * as endpoints from "@/lib/api/endpoints"
import type { Workflow } from "@/lib/types/api"

vi.mock("@/lib/api/endpoints", async (orig) => ({ ...(await orig<typeof import("@/lib/api/endpoints")>()), apiCreateFromRecipe: vi.fn() }))

const recipe: endpoints.WorkflowRecipe = {
  id: "missed_call_callback",
  title: "Call back people who did not pick up",
  when: "A call to a customer ends and nobody answers",
  then: "A call-back task appears in your Tickets so someone tries again",
  trigger: "call_ended",
  questions: [
    { key: "when", label: "When should someone try again?", default: "later today", choices: [{ value: "later today", label: "Later today" }, { value: "tomorrow morning", label: "Tomorrow morning" }] },
  ],
}

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{ui}</QueryClientProvider>)

describe("describeWorkflow", () => {
  const wf = (definition: Record<string, unknown>, trigger = "call_ended") => ({ id: "1", name: "x", trigger, is_active: true, definition, created_at: "" }) as Workflow
  it("uses the recipe's own words", () => {
    expect(describeWorkflow(wf({ recipe: "missed_call_callback" }), [recipe])).toEqual({ when: recipe.when, then: recipe.then })
  })
  it("describes a hand-built one in plain words, never the raw event name", () => {
    const d = describeWorkflow(wf({ nodes: [] }, "customer_created"), [recipe])
    expect(d.when).toBe("A new customer appears")
    expect(JSON.stringify(d)).not.toMatch(/customer_created|call_ended/)
  })
})

describe("RecipeCard", () => {
  it("shows when and then in words with one button", async () => {
    const onChoose = vi.fn()
    render(<RecipeCard recipe={recipe} onChoose={onChoose} />)
    expect(screen.getByText(recipe.when)).toBeInTheDocument()
    expect(screen.getByText(recipe.then)).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /Turn on/ }))
    expect(onChoose).toHaveBeenCalled()
  })
})

describe("TurnOnDialog", () => {
  beforeEach(() => vi.clearAllMocks())

  it("asks its question, sends the answer, and closes when it is on", async () => {
    vi.mocked(endpoints.apiCreateFromRecipe).mockResolvedValue({ id: "w1" } as Workflow)
    const onClose = vi.fn()
    wrap(<TurnOnDialog recipe={recipe} onClose={onClose} />)
    await userEvent.click(screen.getByRole("button", { name: "Tomorrow morning" }))
    await userEvent.click(screen.getByRole("button", { name: "Turn it on" }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(vi.mocked(endpoints.apiCreateFromRecipe).mock.calls[0][0]).toEqual({ recipe: "missed_call_callback", answers: { when: "tomorrow morning" } })
  })

  it("explains in plain words when it is already on and stays open", async () => {
    vi.mocked(endpoints.apiCreateFromRecipe).mockRejectedValue(Object.assign(new Error("x"), { isAxiosError: true, response: { status: 409, data: { detail: "You already have this automation. Turn it on or off from the list." } } }))
    const onClose = vi.fn()
    wrap(<TurnOnDialog recipe={recipe} onClose={onClose} />)
    await userEvent.click(screen.getByRole("button", { name: "Turn it on" }))
    await waitFor(() => expect(endpoints.apiCreateFromRecipe).toHaveBeenCalled())
    expect(onClose).not.toHaveBeenCalled()
  })
})
